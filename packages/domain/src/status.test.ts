import { expect, test } from "vitest";
import { parseIndonesianDate } from "./dates";
import { isStale, lombaStatus } from "./status";

const opens = new Date("2026-10-01T00:00:00+07:00");
const closes = parseIndonesianDate("30 Oktober 2026")!.at;

test.each([
  ["sebelum dibuka", opens, closes, "2026-09-30T23:59:59+07:00", "upcoming"],
  ["tepat saat dibuka", opens, closes, "2026-10-01T00:00:00+07:00", "open"],
  ["detik terakhir hari tenggat", opens, closes, "2026-10-30T23:59:59+07:00", "open"],
  ["tengah malam setelah tenggat", opens, closes, "2026-10-31T00:00:00+07:00", "closed"],
  ["tanggal buka tidak diketahui", null, closes, "2026-10-01T00:00:00+07:00", "open"],
  ["tenggat tidak diketahui", opens, null, "2026-10-02T00:00:00+07:00", "unknown"],
  ["tenggat tidak diketahui dan belum dibuka", opens, null, "2026-09-01T00:00:00+07:00", "unknown"],
])("%s", (_, registrationOpensAt, registrationClosesAt, now, expected) => {
  expect(lombaStatus({ registrationOpensAt, registrationClosesAt }, new Date(now))).toBe(expected);
});

test("data dianggap lama setelah lebih dari 14 hari", () => {
  const now = new Date("2026-10-15T12:00:00+07:00");
  expect(isStale(new Date("2026-10-01T12:00:00+07:00"), now)).toBe(false);
  expect(isStale(new Date("2026-10-01T11:59:59+07:00"), now)).toBe(true);
});
