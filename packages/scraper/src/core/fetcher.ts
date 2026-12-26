import { isIP } from "node:net";
import { setTimeout as wait } from "node:timers/promises";
import robotsParser from "robots-parser";
import { BlockedError, PageError, UnavailableError } from "./errors";
import type { Transport, TransportResponse } from "./transport";

type Robot = ReturnType<typeof robotsParser>;
const MIN_DELAY_MS = 2_000;
const MAX_RETRIES = 3;
const MAX_REDIRECTS = 5;
/** Sumber yang meminta jeda lebih lama dicoba lagi pada jadwal berikutnya, bukan ditunggu atau dilanggar. */
const MAX_WAIT_MS = 10 * 60_000;
const BOT_NAME = "PortalLombaBot";
const READABLE = /^(text\/|application\/(json|xml|[\w.-]+\+(json|xml)))/i;
const CHALLENGE = /captcha|just a moment|attention required|being verified|verify you are human/i;

export type Fetcher = { get(url: string): Promise<string> };
type Options = {
  hosts: readonly string[];
  /** Halaman yang menjelaskan bot ini dan cara menghubungi pengelolanya. */
  contactUrl: string;
  transport: Transport;
  sleep?: (ms: number) => Promise<unknown>;
  now?: () => number;
};

export function readContactUrl(raw: string | undefined): string {
  const url = raw ? URL.parse(raw) : null;
  if (url?.protocol !== "https:" || !url.hostname.includes(".")) {
    throw new Error("Isi SCRAPER_CONTACT_URL dengan alamat https:// halaman kontak portal. Alamat ini dikirim ke setiap sumber.");
  }
  return url.href;
}

function retryAfterMs(value: string | null, now: number): number | null {
  if (!value) return null;
  if (/^\d+$/.test(value.trim())) return Number(value) * 1000;
  const at = Date.parse(value);
  return Number.isNaN(at) ? null : Math.max(0, at - now);
}

/** Halaman pemeriksaan bot biasanya pendek atau terlihat dari judulnya; formulir ber-CAPTCHA di halaman biasa bukan penolakan. */
function isChallenge({ headers, body }: TransportResponse): boolean {
  if (headers.get("cf-mitigated") === "challenge") return true;
  const title = /<title[^>]*>([^<]*)/i.exec(body)?.[1] ?? "";
  return CHALLENGE.test(title) || (body.length < 1_000 && CHALLENGE.test(body));
}

export function createFetcher({ hosts, contactUrl, transport, sleep = wait, now = Date.now }: Options): Fetcher {
  const headers = {
    "user-agent": `${BOT_NAME}/0.1 (+${contactUrl})`,
    accept: "text/html,application/xhtml+xml,application/xml,application/json;q=0.9,text/plain;q=0.8",
    "accept-language": "id,en;q=0.5",
  };
  const lastRequest = new Map<string, number>();
  const robots = new Map<string, Robot>();
  let queue: Promise<unknown> = Promise.resolve();

  function check(url: URL): void {
    if (!["http:", "https:"].includes(url.protocol) || url.port || url.username || url.password) {
      throw new PageError(`Alamat tidak diizinkan: ${url.origin}`);
    }
    if (isIP(url.hostname.replace(/^\[|\]$/g, "")) || !hosts.includes(url.hostname)) {
      throw new PageError(`Domain di luar daftar adapter: ${url.hostname}`);
    }
  }

  async function send(url: URL, delay: number): Promise<TransportResponse> {
    for (let attempt = 0; ; attempt++) {
      const last = lastRequest.get(url.hostname);
      if (last !== undefined) await sleep(Math.max(0, last + delay - now()));

      let response: TransportResponse | null = null;
      let problem: string;
      let requested: number | null = null;
      try {
        response = await transport(url, headers);
        problem = `status ${response.status}`;
      } catch (error) {
        const known = [error, (error as { cause?: unknown }).cause].find((item) => item instanceof PageError);
        if (known) throw known;
        problem = error instanceof Error ? ((error as { code?: string }).code ?? error.name) : "galat jaringan";
      } finally {
        lastRequest.set(url.hostname, now());
      }

      if (response) {
        const { status } = response;
        if (status === 401 || status === 403) throw new BlockedError(`${url.hostname} menolak akses (${status})`);
        if (isChallenge(response)) throw new BlockedError(`${url.hostname} meminta pemeriksaan bot`);
        if (status !== 429 && status < 500) return response;
        requested = retryAfterMs(response.headers.get("retry-after"), now());
      }
      if (attempt === MAX_RETRIES) throw new UnavailableError(`${url.hostname} tidak dapat dijangkau (${problem})`);
      const pause = requested ?? delay * 2 ** attempt;
      if (pause > MAX_WAIT_MS) throw new UnavailableError(`${url.hostname} meminta jeda ${Math.ceil(pause / 60_000)} menit`);
      await sleep(pause);
    }
  }

  async function follow(start: URL, delayFor: (url: URL) => Promise<number>): Promise<TransportResponse> {
    let url = start;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      check(url);
      const response = await send(url, await delayFor(url));
      const location = response.headers.get("location");
      if (response.status < 300 || response.status >= 400 || !location) return response;
      const next = URL.parse(location, url.href);
      if (!next) throw new PageError("Alamat pengalihan tidak valid");
      url = next;
    }
    throw new PageError("Terlalu banyak pengalihan");
  }

  async function robotsFor(url: URL): Promise<Robot> {
    const cached = robots.get(url.origin);
    if (cached) return cached;
    const address = new URL("/robots.txt", url);
    const { status, body } = await follow(address, async () => MIN_DELAY_MS);
    // RFC 9309: 4xx berarti tidak ada aturan. 401/403 dan 5xx sudah dihentikan di send().
    const rules = robotsParser(address.href, status === 200 ? body : "");
    robots.set(url.origin, rules);
    return rules;
  }

  async function get(raw: string): Promise<string> {
    const start = URL.parse(raw);
    if (!start) throw new PageError("Alamat tidak valid");
    const response = await follow(start, async (url) => {
      const rules = await robotsFor(url);
      if (rules.isAllowed(url.href, BOT_NAME) === false) throw new PageError(`Dilarang robots.txt: ${url.pathname}`);
      return Math.max(MIN_DELAY_MS, (rules.getCrawlDelay(BOT_NAME) ?? 0) * 1000);
    });
    if (response.status !== 200) throw new PageError(`Status ${response.status}`);
    const type = response.headers.get("content-type");
    if (type && !READABLE.test(type)) throw new PageError(`Jenis isi tidak didukung: ${type.split(";")[0]}`);
    return response.body;
  }

  return {
    // Satu permintaan pada satu waktu, walaupun adapter memanggilnya bersamaan.
    get(url) {
      const result = queue.then(() => get(url));
      queue = result.catch(() => undefined);
      return result;
    },
  };
}
