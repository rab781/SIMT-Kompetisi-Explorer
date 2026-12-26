import { lookup as dnsLookup } from "node:dns";
import type { LookupFunction } from "node:net";
import { Agent, request } from "undici";
import { isPublicAddress } from "./address";
import { PageError } from "./errors";

export type TransportResponse = { status: number; headers: Headers; body: string };
/** Satu permintaan HTTP tanpa mengikuti pengalihan. */
export type Transport = (url: URL, headers: Record<string, string>) => Promise<TransportResponse>;

const TIMEOUT_MS = 20_000;
const MAX_BYTES = 5 * 1024 * 1024;

/** Alamat diperiksa saat koneksi dibuat, sehingga DNS yang berubah di tengah jalan tidak dapat mengelabui. */
const guardedLookup = (isAllowed: (address: string) => boolean): LookupFunction => (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 0);
    if (addresses.length === 0 || !addresses.every(({ address }) => isAllowed(address))) {
      return callback(new PageError(`Alamat ${hostname} mengarah ke jaringan privat`), "", 0);
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0]!.address, addresses[0]!.family);
  });
};

function decode(bytes: Uint8Array, contentType: string | null): string {
  const charset = /charset=["']?([\w-]+)/i.exec(contentType ?? "")?.[1] ?? "utf-8";
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}

export function createTransport(isAllowed: (address: string) => boolean = isPublicAddress): Transport & { close(): Promise<void> } {
  const agent = new Agent({ connect: { lookup: guardedLookup(isAllowed) } });
  const send: Transport = async (url, headers) => {
    // Tanpa accept-encoding, sehingga batas ukuran berlaku pada isi yang sebenarnya.
    const response = await request(url, { dispatcher: agent, headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of response.body as AsyncIterable<Uint8Array>) {
      size += chunk.byteLength;
      if (size > MAX_BYTES) {
        response.body.destroy();
        throw new PageError("Halaman lebih besar dari 5 MB");
      }
      chunks.push(chunk);
    }
    const received = new Headers();
    for (const [name, value] of Object.entries(response.headers)) {
      if (value !== undefined) received.set(name, Array.isArray(value) ? value.join(", ") : value);
    }
    return { status: response.statusCode, headers: received, body: decode(Buffer.concat(chunks), received.get("content-type")) };
  };
  return Object.assign(send, { close: () => agent.close() });
}
