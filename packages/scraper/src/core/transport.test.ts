import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, test } from "vitest";
import { PageError } from "./errors";
import { createTransport } from "./transport";

let hits = 0;
const server = createServer((request, response) => {
  hits++;
  if (request.url === "/besar") {
    response.on("error", () => {});
    return void response.end(Buffer.alloc(6 * 1024 * 1024));
  }
  if (request.url === "/pindah") return void response.writeHead(302, { location: "/lain" }).end();
  response.writeHead(200, { "content-type": "text/html; charset=iso-8859-1" }).end(Buffer.from([0x63, 0x61, 0x66, 0xe9]));
});
let base: string;
beforeAll(async () => {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise((done) => server.close(done)));

test("menolak nama domain yang mengarah ke jaringan privat sebelum terhubung", async () => {
  const send = createTransport();
  await expect(send(new URL(base), {})).rejects.toThrow(PageError);
  expect(hits).toBe(0);
  await send.close();
});

test("membaca charset, tidak mengikuti pengalihan, dan membatasi ukuran", async () => {
  const send = createTransport(() => true);
  expect((await send(new URL(base), {})).body).toBe("café");
  const moved = await send(new URL("/pindah", base), {});
  expect([moved.status, moved.headers.get("location")]).toEqual([302, "/lain"]);
  await expect(send(new URL("/besar", base), {})).rejects.toThrow("5 MB");
  await send.close();
});
