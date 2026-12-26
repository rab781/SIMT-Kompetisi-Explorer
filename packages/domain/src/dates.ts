/** Tanggal hasil membaca teks sumber. `raw` disimpan agar admin dapat memeriksanya. */
export type ParsedDate = { at: Date; timeKnown: boolean; raw: string };
export type ParsedDateRange = { start: ParsedDate; end: ParsedDate };

/** Jam yang dipakai bila sumber hanya menyebut tanggal: awal atau akhir hari WIB. */
export type DayBoundary = "start" | "end";

type Time = { hour: number; minute: number; second: number; offsetHours: number };
type Parts = { day: number; month: number; year: number | null; weekday: number | null; time: Time | null };

const MONTHS: Record<string, number> = {
  januari: 1, january: 1, jan: 1,
  februari: 2, pebruari: 2, february: 2, feb: 2,
  maret: 3, march: 3, mar: 3,
  april: 4, apr: 4,
  mei: 5, may: 5,
  juni: 6, june: 6, jun: 6,
  juli: 7, july: 7, jul: 7,
  agustus: 8, august: 8, agu: 8, agt: 8, ags: 8, aug: 8,
  september: 9, sept: 9, sep: 9,
  oktober: 10, october: 10, okt: 10, oct: 10,
  november: 11, nopember: 11, nov: 11, nop: 11,
  desember: 12, december: 12, des: 12, dec: 12,
};
const WEEKDAYS: Record<string, number> = {
  minggu: 0, ahad: 0, sunday: 0,
  senin: 1, monday: 1,
  selasa: 2, tuesday: 2,
  rabu: 3, wednesday: 3,
  kamis: 4, thursday: 4,
  "jum'at": 5, jumat: 5, friday: 5,
  sabtu: 6, saturday: 6,
};
const ZONE_OFFSET: Record<string, number> = { wib: 7, wita: 8, wit: 9 };
const WIB_OFFSET = 7;

const either = (words: Record<string, number>) => Object.keys(words).join("|");
const WEEKDAY = `(?:(?<weekday>${either(WEEKDAYS)}),?\\s+)?`;
const TIME =
  "(?:(?:t|,?\\s*(?:(?:pukul|pkl\\.?|jam|-)\\s*)?)(?<hour>\\d{1,2})[.:](?<minute>\\d{2})(?:[.:](?<second>\\d{2}))?(?:\\s*(?<zone>wib|wita|wit))?)?";

const PATTERNS = [
  new RegExp(`^${WEEKDAY}(?<day>\\d{1,2})\\s+(?<monthName>${either(MONTHS)})\\.?(?:\\s+(?<year>\\d{4}))?${TIME}$`),
  // Angka selalu dibaca hari/bulan/tahun, sesuai kebiasaan Indonesia.
  new RegExp(`^${WEEKDAY}(?<day>\\d{1,2})(?<sep>[/.-])(?<month>\\d{1,2})\\k<sep>(?<year>\\d{4})${TIME}$`),
  new RegExp(`^(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})${TIME}$`),
];
const WITH_OFFSET = /^(\d{4}-\d{2}-\d{2})t\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:z|[+-]\d{2}:\d{2})$/;
const RANGE_SEPARATOR = /\s+(?:s\/d|s\.d\.?|sd|sampai(?:\s+dengan)?|hingga|-)\s+/;

function clean(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[‐-―]/g, "-")
    .replace(/’/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function isCalendarDate(year: number, month: number, day: number): boolean {
  const date = new Date(Date.UTC(year, month - 1, day));
  return year >= 2000 && year <= 2100 && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function readParts(text: string): Parts | null {
  for (const pattern of PATTERNS) {
    const g = pattern.exec(text)?.groups;
    if (!g) continue;
    const time = g.hour
      ? {
          hour: Number(g.hour),
          minute: Number(g.minute),
          second: Number(g.second ?? 0),
          offsetHours: g.zone ? ZONE_OFFSET[g.zone]! : WIB_OFFSET,
        }
      : null;
    if (time) {
      const inDay = time.hour <= 23 && time.minute <= 59 && time.second <= 59;
      const endOfDay = time.hour === 24 && time.minute === 0 && time.second === 0;
      if (!inDay && !endOfDay) return null;
    }
    return {
      day: Number(g.day),
      month: g.monthName ? MONTHS[g.monthName]! : Number(g.month),
      year: g.year ? Number(g.year) : null,
      weekday: g.weekday ? WEEKDAYS[g.weekday]! : null,
      time,
    };
  }
  return null;
}

function toDate(parts: Parts, boundary: DayBoundary, raw: string): ParsedDate | null {
  const { year, month, day, weekday, time } = parts;
  if (year === null || !isCalendarDate(year, month, day)) return null;
  // Hari dan tanggal yang bertentangan berarti salah satunya salah ketik.
  if (weekday !== null && new Date(Date.UTC(year, month - 1, day)).getUTCDay() !== weekday) return null;

  const fallback = boundary === "end" ? [23, 59, 59] : [0, 0, 0];
  const [hour, minute, second] = time ? [time.hour, time.minute, time.second] : fallback;
  const offset = time?.offsetHours ?? WIB_OFFSET;
  return {
    at: new Date(Date.UTC(year, month - 1, day, hour! - offset, minute, second)),
    timeKnown: time !== null,
    raw,
  };
}

/**
 * Membaca satu tanggal. Mengembalikan `null` bila teks tidak lengkap, bertentangan,
 * atau memuat hal lain, sehingga datanya masuk tinjauan dan tidak ditebak.
 */
export function parseIndonesianDate(raw: string, boundary: DayBoundary = "end"): ParsedDate | null {
  const text = clean(raw);
  const dated = WITH_OFFSET.exec(text);
  if (dated) {
    const [year, month, day] = dated[1]!.split("-").map(Number);
    const at = new Date(text.toUpperCase());
    return isCalendarDate(year!, month!, day!) && !Number.isNaN(at.getTime()) ? { at, timeKnown: true, raw } : null;
  }
  const parts = readParts(text);
  return parts && toDate(parts, boundary, raw);
}

/** Membaca rentang seperti "1-15 Januari 2026" atau "20 Desember s.d. 5 Januari 2027". */
export function parseIndonesianDateRange(raw: string): ParsedDateRange | null {
  const text = clean(raw);
  const compact = /^(\d{1,2})\s*-\s*(\d{1,2}\s+[a-z].*)$/.exec(text);
  const sides = compact ? [compact[1]!, compact[2]!] : text.split(RANGE_SEPARATOR);
  if (sides.length !== 2) return null;

  const right = readParts(sides[1]!);
  if (!right || right.year === null) return null;
  const end = toDate(right, "end", raw);
  if (!end) return null;

  const dayOnly = /^\d{1,2}$/.test(sides[0]!);
  const left: Parts | null = dayOnly
    ? { ...right, day: Number(sides[0]), weekday: null, time: null }
    : readParts(sides[0]!);
  if (!left) return null;
  if (left.year === null) {
    const crossesYear = left.month > right.month;
    left.year = right.year - (crossesYear ? 1 : 0);
  }
  const start = toDate(left, "start", raw);
  return start && start.at <= end.at ? { start, end } : null;
}
