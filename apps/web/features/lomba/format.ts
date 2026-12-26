import { PORTAL_TIME_ZONE, PROVINCES } from "@portal-lomba/domain";
import { FEE_LABELS, PARTICIPATION_LABELS, UNKNOWN } from "./labels";
import type { Lomba } from "./queries";

const formatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("id-ID", { timeZone: PORTAL_TIME_ZONE, ...options });

const longDate = formatter({ day: "numeric", month: "long", year: "numeric" });
const fullDate = formatter({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const time = formatter({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const parts = { day: formatter({ day: "numeric" }), month: formatter({ month: "short" }), year: formatter({ year: "numeric" }) };
const clock = formatter({ hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const isoDay = new Intl.DateTimeFormat("en-CA", { timeZone: PORTAL_TIME_ZONE });

const formatTime = (at: Date) => `${time.format(at).replace(":", ".")} WIB`;

/** Nilai untuk input date dan time, dalam WIB. */
export const toInputDate = (at: Date | null): string => (at ? isoDay.format(at) : "");
export const toInputTime = (at: Date): string => clock.format(at).replaceAll(".", ":").slice(0, 5);

export const formatDate = (at: Date | null): string => (at ? longDate.format(at) : UNKNOWN);
export const formatDateTime = (at: Date): string => `${longDate.format(at)}, ${formatTime(at)}`;

export const calendarParts = (at: Date) => ({
  day: parts.day.format(at),
  month: parts.month.format(at),
  year: parts.year.format(at),
});

export function formatDeadline(at: Date | null, timeKnown: boolean): string {
  if (!at) return UNKNOWN;
  return `${fullDate.format(at)}, ${formatTime(at)}${timeKnown ? "" : " (jam tidak disebutkan)"}`;
}

/** Selisih hari kalender WIB, bukan kelipatan 24 jam. */
export function daysLeftText(closesAt: Date, now: Date): string {
  const days = Math.round((Date.parse(isoDay.format(closesAt)) - Date.parse(isoDay.format(now))) / 86_400_000);
  if (days === 0) return "Tutup hari ini";
  if (days === 1) return "Tutup besok";
  return `${days} hari lagi`;
}

export function formatDateRange(start: Date | null, end: Date | null): string {
  if (!start && !end) return UNKNOWN;
  if (!start) return `Sampai ${formatDate(end)}`;
  if (!end || isoDay.format(start) === isoDay.format(end)) return formatDate(start);
  return `${formatDate(start)} sampai ${formatDate(end)}`;
}

const rupiah = (value: number) => `Rp${value.toLocaleString("id-ID")}`;

export function formatFee({ feeType, feeMin, feeMax }: Pick<Lomba, "feeType" | "feeMin" | "feeMax">): string {
  if (feeType === "free") return FEE_LABELS.free;
  if (feeMin !== null && feeMax !== null) return feeMin === feeMax ? rupiah(feeMin) : `${rupiah(feeMin)} sampai ${rupiah(feeMax)}`;
  if (feeMin !== null) return `Mulai ${rupiah(feeMin)}`;
  if (feeMax !== null) return `Paling banyak ${rupiah(feeMax)}`;
  return feeType === "paid" ? `${FEE_LABELS.paid}, nominal belum diketahui` : UNKNOWN;
}

export function formatParticipation({ participation, teamMin, teamMax }: Pick<Lomba, "participation" | "teamMin" | "teamMax">): string {
  if (!participation) return UNKNOWN;
  const label = PARTICIPATION_LABELS[participation];
  if (participation === "individual" || (teamMin === null && teamMax === null)) return label;
  if (teamMin === null) return `${label}, paling banyak ${teamMax} orang`;
  if (teamMax === null) return `${label}, minimal ${teamMin} orang`;
  return `${label}, ${teamMin === teamMax ? teamMin : `${teamMin} sampai ${teamMax}`} orang`;
}

export function formatLocation({ format, provinceCode }: Pick<Lomba, "format" | "provinceCode">): string {
  if (provinceCode) return PROVINCES[provinceCode];
  return format === "online" ? "Daring, tanpa lokasi" : UNKNOWN;
}

export const formatList = <T extends string>(values: T[], labels: Record<T, string>): string =>
  values.map((value) => labels[value]).join(", ") || UNKNOWN;
