import { expect, test } from "vitest";
import { isHttpUrl, isSharedUrl, normalizeUrl } from "./url";

test.each([
  ["http://WWW.Contoh.id/Lomba/", "https://contoh.id/Lomba"],
  ["https://contoh.id/a?utm_source=ig&b=2&a=1", "https://contoh.id/a?a=1&b=2"],
  ["https://contoh.id/a#daftar", "https://contoh.id/a"],
  ["https://contoh.id:443/a", "https://contoh.id/a"],
])("URL setara: %s", (a, b) => expect(normalizeUrl(a)).toBe(normalizeUrl(b)));

test.each([
  ["https://contoh.id/a?id=1", "https://contoh.id/a?id=2"],
  ["https://contoh.id/#/lomba-a", "https://contoh.id/#/lomba-b"],
  ["https://contoh.id/Lomba", "https://contoh.id/lomba"],
])("URL berbeda: %s", (a, b) => expect(normalizeUrl(a)).not.toBe(normalizeUrl(b)));

test.each(["javascript:alert(1)", "ftp://contoh.id", "https://bank.id@jahat.id/", "contoh.id", ""])(
  "menolak %j",
  (raw) => {
    expect(isHttpUrl(raw)).toBe(false);
    expect(normalizeUrl(raw)).toBeNull();
  },
);

test.each([
  ["https://contoh.id/", true],
  ["https://instagram.com/panitia/", true],
  ["https://linktr.ee/panitia", true],
  ["https://instagram.com/p/abc", false],
  ["https://contoh.id/lomba-esai", false],
  ["https://contoh.id/?id=7", false],
  ["https://contoh.id/#/lomba-a", false],
])("alamat bersama: %s", (raw, shared) => expect(isSharedUrl(normalizeUrl(raw)!)).toBe(shared));
