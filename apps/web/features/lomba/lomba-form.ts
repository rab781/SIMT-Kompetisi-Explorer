import type { LombaFacts } from "@portal-lomba/domain";
import { toInputDate, toInputTime } from "./format";
import type { Lomba } from "./queries";

/** Fakta lomba yang dapat diisi di formulir, dalam bentuk yang sama dengan hasil query. */
export type LombaFormSource = Pick<
  Lomba,
  | "title" | "summary" | "organizerName" | "officialUrl" | "registrationOpensAt" | "registrationClosesAt"
  | "deadlineTimeKnown" | "startsAt" | "endsAt" | "educationLevels" | "fields" | "feeType" | "feeMin" | "feeMax"
  | "format" | "provinceCode" | "participation" | "teamMin" | "teamMax"
>;

export function toFormValues(source: LombaFormSource) {
  const closesAt = source.registrationClosesAt;
  return {
    ...source,
    registrationOpensAt: toInputDate(source.registrationOpensAt),
    registrationClosesAt: toInputDate(closesAt),
    registrationClosesTime: closesAt && source.deadlineTimeKnown ? toInputTime(closesAt) : "",
    startsAt: toInputDate(source.startsAt),
    endsAt: toInputDate(source.endsAt),
  };
}
export type LombaFormValues = ReturnType<typeof toFormValues>;

export const readText = (data: FormData, name: string): string => {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
};
const orNull = (data: FormData, name: string) => readText(data, name) || null;
const numberOrNull = (data: FormData, name: string) => {
  const value = readText(data, name);
  return value ? Number(value) : null;
};

/** Membaca isian lomba dari formulir. Pemeriksaannya dilakukan skema di packages/domain. */
export function readLombaForm(data: FormData) {
  const closesDate = readText(data, "registrationClosesAt");
  const closesTime = readText(data, "registrationClosesTime");
  return {
    title: readText(data, "title"),
    summary: orNull(data, "summary"),
    organizerName: orNull(data, "organizerName"),
    officialUrl: orNull(data, "officialUrl"),
    registrationOpensAt: orNull(data, "registrationOpensAt"),
    registrationClosesAt: closesDate ? (closesTime ? `${closesDate}T${closesTime}` : closesDate) : null,
    startsAt: orNull(data, "startsAt"),
    endsAt: orNull(data, "endsAt"),
    educationLevels: data.getAll("educationLevels"),
    fields: data.getAll("fields"),
    feeType: orNull(data, "feeType"),
    feeMin: numberOrNull(data, "feeMin"),
    feeMax: numberOrNull(data, "feeMax"),
    format: orNull(data, "format"),
    provinceCode: orNull(data, "provinceCode"),
    participation: orNull(data, "participation"),
    teamMin: numberOrNull(data, "teamMin"),
    teamMax: numberOrNull(data, "teamMax"),
  };
}

/** Bentuk JSON dari fakta yang disimpan di submissions.payload. */
export function payloadToFormSource(payload: Record<string, unknown>): LombaFormSource {
  const facts = payload as unknown as LombaFacts;
  const date = (value: { at: Date | string } | null | undefined) => (value ? new Date(value.at) : null);
  return {
    ...facts,
    registrationOpensAt: date(facts.registrationOpensAt),
    registrationClosesAt: date(facts.registrationClosesAt),
    deadlineTimeKnown: facts.registrationClosesAt?.timeKnown ?? false,
    startsAt: date(facts.startsAt),
    endsAt: date(facts.endsAt),
  };
}

/** Pesan pertama untuk setiap isian, dari hasil pemeriksaan Zod. */
export function fieldErrors(issues: readonly { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}
