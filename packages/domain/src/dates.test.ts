import { describe, expect, test } from "vitest";
import { parseIndonesianDate, parseIndonesianDateRange } from "./dates";

const iso = (raw: string, boundary?: "start" | "end") => parseIndonesianDate(raw, boundary)?.at.toISOString() ?? null;

describe("parseIndonesianDate", () => {
  test.each([
    ["30 Oktober 2026", "2026-10-30T16:59:59.000Z"],
    ["Jumat, 30 Okt 2026", "2026-10-30T16:59:59.000Z"],
    ["Jum’at, 30 Oktober 2026", "2026-10-30T16:59:59.000Z"],
    ["  7  NOPEMBER  2026 ", "2026-11-07T16:59:59.000Z"],
    ["30/10/2026", "2026-10-30T16:59:59.000Z"],
    ["2026-10-30", "2026-10-30T16:59:59.000Z"],
    ["29 Februari 2028", "2028-02-29T16:59:59.000Z"],
  ])("tanpa jam memakai 23.59.59 WIB: %s", (raw, expected) => {
    expect(iso(raw)).toBe(expected);
    expect(parseIndonesianDate(raw)).toMatchObject({ timeKnown: false, raw });
  });

  test.each([
    ["30 Oktober 2026 pukul 23.59 WIB", "2026-10-30T16:59:00.000Z"],
    ["30 Oktober 2026, pkl. 23:59 WITA", "2026-10-30T15:59:00.000Z"],
    ["30 Oktober 2026 - 12.00 WIT", "2026-10-30T03:00:00.000Z"],
    ["30 Oktober 2026 jam 12.00", "2026-10-30T05:00:00.000Z"],
    ["30 Oktober 2026 pukul 24.00 WIB", "2026-10-30T17:00:00.000Z"],
    ["2026-10-30T23:59", "2026-10-30T16:59:00.000Z"],
    ["2026-10-30T10:00:00Z", "2026-10-30T10:00:00.000Z"],
    ["2026-10-30T10:00:00+07:00", "2026-10-30T03:00:00.000Z"],
  ])("membaca jam dan zona: %s", (raw, expected) => {
    expect(iso(raw)).toBe(expected);
    expect(parseIndonesianDate(raw)?.timeKnown).toBe(true);
  });

  test("tanggal mulai tanpa jam memakai awal hari WIB", () => {
    expect(iso("30 Oktober 2026", "start")).toBe("2026-10-29T17:00:00.000Z");
  });

  test.each([
    "", "segera", "Oktober 2026", "30 Oktober", "31 April 2026", "29 Februari 2027", "10/30/2026", "30/10/26",
    "2026-02-30T10:00:00Z", "30 Oktober 2026 pukul 25.00", "30 Oktober 2026 pukul 24.01", "30 Oktober 2026 11:59 PM",
    "Senin, 30 Oktober 2026", "30 Oktober 2026 (diperpanjang)", "30 Oktober 1999",
  ])("tidak menebak: %j", (raw) => {
    expect(parseIndonesianDate(raw)).toBeNull();
  });
});

describe("parseIndonesianDateRange", () => {
  test.each([
    ["1-15 Januari 2026", "2025-12-31T17:00:00.000Z", "2026-01-15T16:59:59.000Z"],
    ["1 – 15 Januari 2026", "2025-12-31T17:00:00.000Z", "2026-01-15T16:59:59.000Z"],
    ["1 Januari s.d. 15 Februari 2026", "2025-12-31T17:00:00.000Z", "2026-02-15T16:59:59.000Z"],
    ["20 Desember s/d 5 Januari 2027", "2026-12-19T17:00:00.000Z", "2027-01-05T16:59:59.000Z"],
    ["01/02/2026 - 10/02/2026", "2026-01-31T17:00:00.000Z", "2026-02-10T16:59:59.000Z"],
    ["1 Maret 2026 sampai dengan 2 Maret 2026 pukul 12.00 WIB", "2026-02-28T17:00:00.000Z", "2026-03-02T05:00:00.000Z"],
  ])("%s", (raw, start, end) => {
    const range = parseIndonesianDateRange(raw);
    expect(range?.start.at.toISOString()).toBe(start);
    expect(range?.end.at.toISOString()).toBe(end);
  });

  test.each(["15 Januari 2026", "28 - 5 Januari 2026", "1 Mei 2026 - 1 April 2026", "1 Januari - 5 Februari", "a - b"])(
    "tidak menebak: %s",
    (raw) => expect(parseIndonesianDateRange(raw)).toBeNull(),
  );
});
