import { z } from "zod";
import { isHttpUrl } from "./url";
import { EDUCATION_LEVELS, FEE_TYPES, FIELDS, FORMATS, PARTICIPATIONS, PROVINCE_CODES } from "./vocabulary";

export const text = (min: number, max: number) =>
  z
    .string()
    .transform((value) => value.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(min, `Isi minimal ${min} karakter`).max(max, `Isi maksimal ${max} karakter`));

export const httpUrl = z.string().trim().max(2000).refine(isHttpUrl, "Isi tautan lengkap yang diawali https://");

export const uniqueList = <T extends readonly [string, ...string[]]>(values: T) =>
  z.array(z.enum(values)).transform((list) => [...new Set(list)]);

const wholeNumber = (min: number, max: number) => {
  const message = `Isi angka bulat ${min.toLocaleString("id-ID")} sampai ${max.toLocaleString("id-ID")}`;
  return z.int(message).min(min, message).max(max, message);
};
const rupiah = wholeNumber(0, 1_000_000_000);
const teamSize = wholeNumber(1, 100);
const parsedDate = z.object({ at: z.date(), timeKnown: z.boolean(), raw: z.string().max(200) });

/** Fakta lomba yang sama untuk hasil scraping dan kiriman. `null` berarti belum diketahui. */
export const lombaFactsShape = {
  title: text(3, 200),
  organizerName: text(2, 200).nullable(),
  officialUrl: httpUrl.nullable(),
  summary: text(1, 500).nullable(),
  registrationOpensAt: parsedDate.nullable(),
  registrationClosesAt: parsedDate.nullable(),
  startsAt: parsedDate.nullable(),
  endsAt: parsedDate.nullable(),
  openToStudents: z.boolean().nullable(),
  educationLevels: uniqueList(EDUCATION_LEVELS),
  fields: uniqueList(FIELDS),
  feeType: z.enum(FEE_TYPES).nullable(),
  feeMin: rupiah.nullable(),
  feeMax: rupiah.nullable(),
  format: z.enum(FORMATS).nullable(),
  provinceCode: z.enum(PROVINCE_CODES).nullable(),
  participation: z.enum(PARTICIPATIONS).nullable(),
  teamMin: teamSize.nullable(),
  teamMax: teamSize.nullable(),
};

export type LombaFacts = z.output<z.ZodObject<typeof lombaFactsShape>>;
type Issues = { addIssue(issue: { code: "custom"; path: string[]; message: string }): void };

/** Menolak fakta yang saling bertentangan. */
export function checkFacts(facts: LombaFacts, ctx: Issues): void {
  const fail = (path: keyof LombaFacts, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  const { registrationOpensAt: opens, registrationClosesAt: closes, startsAt, endsAt } = facts;

  if (opens && closes && opens.at > closes.at) fail("registrationClosesAt", "Tenggat harus setelah pendaftaran dibuka");
  if (startsAt && endsAt && startsAt.at > endsAt.at) fail("endsAt", "Tanggal selesai harus setelah tanggal mulai");
  if (facts.feeMin !== null && facts.feeMax !== null && facts.feeMin > facts.feeMax) {
    fail("feeMax", "Biaya tertinggi harus sama dengan atau lebih dari biaya terendah");
  }
  if (facts.feeType === "free" && ((facts.feeMin ?? 0) > 0 || (facts.feeMax ?? 0) > 0)) {
    fail("feeType", "Lomba gratis tidak boleh memiliki biaya");
  }
  if (facts.teamMin !== null && facts.teamMax !== null && facts.teamMin > facts.teamMax) {
    fail("teamMax", "Anggota terbanyak harus sama dengan atau lebih dari anggota tersedikit");
  }
  if (facts.participation === "individual" && (facts.teamMax ?? 1) > 1) {
    fail("participation", "Lomba individu tidak boleh memiliki ukuran tim");
  }
  if (facts.openToStudents === false && facts.educationLevels.length > 0) {
    fail("openToStudents", "Jenjang kuliah terisi, tetapi lomba ditandai tidak menerima mahasiswa");
  }
}

/** Hasil adapter sumber sebelum masuk database. */
export const lombaDraftSchema = z
  .strictObject({ externalId: z.string().trim().min(1).max(300), sourceUrl: httpUrl, ...lombaFactsShape })
  .superRefine(checkFacts);
export type LombaDraft = z.output<typeof lombaDraftSchema>;

/** Apakah lomba boleh terbit di portal mahasiswa. `review` berarti sumber tidak menyebutkannya. */
export function studentEligibility(
  facts: Pick<LombaDraft, "openToStudents" | "educationLevels">,
): "eligible" | "ineligible" | "review" {
  if (facts.openToStudents === false) return "ineligible";
  return facts.openToStudents || facts.educationLevels.length > 0 ? "eligible" : "review";
}
