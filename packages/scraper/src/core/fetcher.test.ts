import { expect, test } from "vitest";
import { BlockedError, PageError, UnavailableError } from "./errors";
import { createFetcher, readContactUrl } from "./fetcher";

type Reply = { status?: number; headers?: Record<string, string>; body?: string } | Error;
const HOST = "https://lomba.test";

/** Situs tiruan dengan jam tiruan: tidak ada permintaan jaringan dan tidak ada waktu tunggu sungguhan. */
function site(pages: Record<string, Reply | Reply[]>, hosts = ["lomba.test"]) {
  let clock = 0;
  const calls: { url: string; at: number; agent: string }[] = [];
  const fetcher = createFetcher({
    hosts, contactUrl: "https://portal.test/kontak", now: () => clock, sleep: async (ms) => void (clock += ms),
    transport: async (url, headers) => {
      calls.push({ url: url.href, at: clock, agent: headers["user-agent"]! });
      clock += 100;
      const entry = pages[url.href] ?? pages[url.pathname] ?? { status: 404 };
      const reply = Array.isArray(entry) ? (entry.length > 1 ? entry.shift()! : entry[0]!) : entry;
      if (reply instanceof Error) throw reply;
      return { status: reply.status ?? 200, headers: new Headers(reply.headers), body: reply.body ?? "" };
    },
  });
  return { calls, get: (path: string) => fetcher.get(new URL(path, HOST).href), paths: () => calls.map((call) => new URL(call.url).pathname) };
}

test("membaca robots.txt sekali, memberi jeda 2 detik, dan memperkenalkan diri", async () => {
  const { get, calls, paths } = site({ "/a": { body: "A" }, "/b": { body: "B" } });
  expect(await Promise.all([get("/a"), get("/b")])).toEqual(["A", "B"]);
  expect(paths()).toEqual(["/robots.txt", "/a", "/b"]);
  for (const i of [1, 2]) expect(calls[i]!.at - calls[i - 1]!.at).toBeGreaterThanOrEqual(2_000);
  expect(calls[0]!.agent).toBe("PortalLombaBot/0.1 (+https://portal.test/kontak)");
});

test("tidak meminta jalur yang dilarang robots.txt, termasuk lewat pengalihan", async () => {
  const { get, paths } = site({
    "/robots.txt": { body: "User-agent: *\nDisallow: /api/\nDisallow: /*?\nAllow: /api/publik" },
    "/api/publik": { body: "ok" }, "/pindah": { status: 302, headers: { location: "/api/data" } },
  });
  await expect(get("/api/data")).rejects.toThrow(PageError);
  await expect(get("/lomba?hal=2")).rejects.toThrow("robots.txt");
  await expect(get("/pindah")).rejects.toThrow("robots.txt");
  expect(await get("/api/publik")).toBe("ok");
  expect(paths()).toEqual(["/robots.txt", "/pindah", "/api/publik"]);
});

test("aturan khusus bot ini dan Crawl-delay dipatuhi", async () => {
  const { get, calls } = site({
    "/robots.txt": { body: "User-agent: *\nDisallow:\n\nUser-agent: PortalLombaBot\nCrawl-delay: 10\nDisallow: /b" }, "/a": {},
  });
  await get("/a");
  await expect(get("/b")).rejects.toThrow("robots.txt");
  expect(calls[1]!.at - calls[0]!.at).toBeGreaterThanOrEqual(10_000);
});

test.each<[string, Reply]>([
  ["401", { status: 401 }], ["403", { status: 403 }],
  ["tantangan Cloudflare", { status: 503, headers: { "cf-mitigated": "challenge" } }],
  ["halaman verifikasi", { body: "<p>Please wait while your request is being verified...</p>" }],
])("%s menghentikan sumber tanpa mencoba ulang", async (_, reply) => {
  const page = site({ "/a": reply });
  await expect(page.get("/a")).rejects.toThrow(BlockedError);
  expect(page.paths()).toEqual(["/robots.txt", "/a"]);
  await expect(site({ "/robots.txt": reply }).get("/a")).rejects.toThrow(BlockedError);
});

test("formulir ber-CAPTCHA di halaman biasa bukan penolakan", async () => {
  const body = `<title>Lomba Esai</title>${"isi ".repeat(500)}<div class="g-recaptcha"></div>`;
  expect(await site({ "/a": { body } }).get("/a")).toBe(body);
});

test("robots.txt yang galat 5xx berarti tidak ada halaman yang diminta", async () => {
  const { get, paths } = site({ "/robots.txt": { status: 500 }, "/a": {} });
  await expect(get("/a")).rejects.toThrow(UnavailableError);
  expect(new Set(paths())).toEqual(new Set(["/robots.txt"]));
});

test("mencoba ulang 429, 5xx, dan galat jaringan sampai tiga kali serta mematuhi Retry-After", async () => {
  const good = site({ "/a": [{ status: 429, headers: { "retry-after": "30" } }, { status: 502 }, new Error("putus"), { body: "A" }] });
  expect(await good.get("/a")).toBe("A");
  expect(good.calls[2]!.at - good.calls[1]!.at).toBeGreaterThanOrEqual(30_000);
  const bad = site({ "/a": { status: 500 } });
  await expect(bad.get("/a")).rejects.toThrow(UnavailableError);
  expect(bad.paths()).toHaveLength(1 + 4);
  const long = site({ "/a": { status: 503, headers: { "retry-after": "86400" } } });
  await expect(long.get("/a")).rejects.toThrow("1440 menit");
  expect(long.paths()).toHaveLength(2);
});

test("404 tidak dicoba ulang", async () => {
  const { get, paths } = site({});
  await expect(get("/a")).rejects.toThrow("Status 404");
  expect(paths()).toEqual(["/robots.txt", "/a"]);
});

test.each(["https://lain.test/", "http://127.0.0.1/", "http://[::1]/", "https://lomba.test:8443/", "https://a:b@lomba.test/", "file:///etc/passwd"])(
  "menolak %s, langsung maupun lewat pengalihan", async (target) => {
    const direct = site({}, ["lomba.test", "127.0.0.1", "[::1]"]);
    await expect(direct.get(target)).rejects.toThrow(PageError);
    expect(direct.calls).toEqual([]);
    const redirected = site({ "/a": { status: 301, headers: { location: target } } });
    await expect(redirected.get("/a")).rejects.toThrow(PageError);
    expect(redirected.paths()).toEqual(["/robots.txt", "/a"]);
  });

test("pengalihan berputar dan berkas bukan teks ditolak", async () => {
  await expect(site({ "/a": { status: 302, headers: { location: "/a" } } }).get("/a")).rejects.toThrow("pengalihan");
  await expect(site({ "/a": { headers: { "content-type": "image/png" } } }).get("/a")).rejects.toThrow("image/png");
});

test("halaman kontak wajib berupa alamat https publik", () => {
  expect(readContactUrl("https://portal.id/kontak")).toBe("https://portal.id/kontak");
  for (const url of [undefined, "", "http://portal.id", "https://localhost", "portal.id"]) expect(() => readContactUrl(url)).toThrow("SCRAPER_CONTACT_URL");
});
