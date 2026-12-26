import { describe, expect, test } from "vitest";
import {
  daysLeftText, formatDateRange, formatDeadline, formatFee, formatList, formatLocation, formatParticipation,
} from "./format";
import { LEVEL_LABELS } from "./labels";

const wib = (text: string) => new Date(`${text}+07:00`);

test("tenggat memuat tanggal lengkap, WIB, dan tanda jam yang tidak disebutkan", () => {
  expect(formatDeadline(wib("2027-01-31T16:05:00"), true)).toBe("Minggu, 31 Januari 2027, 16.05 WIB");
  expect(formatDeadline(wib("2027-01-31T23:59:59"), false)).toBe("Minggu, 31 Januari 2027, 23.59 WIB (jam tidak disebutkan)");
  expect(formatDeadline(null, false)).toBe("Belum diketahui");
});

test.each([
  ["2027-01-10T00:30:00", "2027-01-10T23:59:59", "Tutup hari ini"],
  ["2027-01-10T23:30:00", "2027-01-11T00:10:00", "Tutup besok"],
  ["2027-01-10T23:30:00", "2027-01-13T00:10:00", "3 hari lagi"],
])("sisa hari dari %s ke %s dihitung menurut kalender WIB", (now, closes, expected) =>
  expect(daysLeftText(wib(closes), wib(now))).toBe(expected));

test("rentang tanggal", () => {
  const start = wib("2027-02-01T00:00:00");
  expect(formatDateRange(start, wib("2027-02-01T23:59:59"))).toBe("1 Februari 2027");
  expect(formatDateRange(start, wib("2027-02-03T23:59:59"))).toBe("1 Februari 2027 sampai 3 Februari 2027");
  expect(formatDateRange(null, start)).toBe("Sampai 1 Februari 2027");
  expect(formatDateRange(null, null)).toBe("Belum diketahui");
});

describe("biaya", () => {
  test.each([
    ["free", null, null, "Gratis"],
    ["paid", 50_000, 50_000, "Rp50.000"],
    ["paid", 50_000, 100_000, "Rp50.000 sampai Rp100.000"],
    ["paid", 50_000, null, "Mulai Rp50.000"],
    ["paid", null, 100_000, "Paling banyak Rp100.000"],
    ["paid", null, null, "Berbayar, nominal belum diketahui"],
    [null, null, null, "Belum diketahui"],
  ] as const)("%s %s %s", (feeType, feeMin, feeMax, expected) =>
    expect(formatFee({ feeType, feeMin, feeMax })).toBe(expected));
});

describe("peserta", () => {
  test.each([
    ["individual", 1, 1, "Individu"],
    ["team", 3, 3, "Tim, 3 orang"],
    ["both", 1, 3, "Individu atau tim, 1 sampai 3 orang"],
    ["team", 2, null, "Tim, minimal 2 orang"],
    ["team", null, 5, "Tim, paling banyak 5 orang"],
    ["team", null, null, "Tim"],
    [null, null, null, "Belum diketahui"],
  ] as const)("%s %s %s", (participation, teamMin, teamMax, expected) =>
    expect(formatParticipation({ participation, teamMin, teamMax })).toBe(expected));
});

test("lokasi dan daftar kosong", () => {
  expect(formatLocation({ format: "offline", provinceCode: "35" })).toBe("Jawa Timur");
  expect(formatLocation({ format: "online", provinceCode: null })).toBe("Daring, tanpa lokasi");
  expect(formatLocation({ format: "offline", provinceCode: null })).toBe("Belum diketahui");
  expect(formatList(["s1", "d4"], LEVEL_LABELS)).toBe("S1, D4");
  expect(formatList([], LEVEL_LABELS)).toBe("Belum diketahui");
});
