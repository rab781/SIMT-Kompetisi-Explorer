import { z } from "zod";
import { EDUCATION_LEVELS, FEE_TYPES, FIELDS, FORMATS, PROVINCE_CODES } from "./vocabulary";

export type LombaFilter = {
  query: string;
  educationLevels: (typeof EDUCATION_LEVELS)[number][];
  fields: (typeof FIELDS)[number][];
  feeType: (typeof FEE_TYPES)[number] | null;
  format: (typeof FORMATS)[number] | null;
  provinceCode: (typeof PROVINCE_CODES)[number] | null;
  /** Lomba dengan participation "both" cocok untuk keduanya. */
  participation: "individual" | "team" | null;
  page: number;
};
export type RawSearchParams = Record<string, string | string[] | undefined>;

const first = (value: unknown) => (Array.isArray(value) ? value[0] : value);
const one = <T extends z.ZodType>(schema: T) => z.preprocess(first, schema);

/** Menerima ?bidang=data&bidang=riset maupun ?bidang=data,riset; nilai asing dibuang. */
const many = <T extends readonly string[]>(allowed: T) =>
  z.preprocess((value) => {
    const given = new Set([value].flat().flatMap((item) => (typeof item === "string" ? item.split(",") : [])));
    return allowed.filter((item) => given.has(item));
  }, z.custom<T[number][]>());

const schema = z.object({
  q: one(z.string().transform((value) => value.replace(/\s+/g, " ").trim().slice(0, 100)).catch("")),
  jenjang: many(EDUCATION_LEVELS),
  bidang: many(FIELDS),
  biaya: one(z.enum(FEE_TYPES).nullable().catch(null)),
  format: one(z.enum(FORMATS).nullable().catch(null)),
  provinsi: one(z.enum(PROVINCE_CODES).nullable().catch(null)),
  peserta: one(z.enum(["individual", "team"]).nullable().catch(null)),
  page: one(z.string().regex(/^[1-9]\d{0,3}$/).transform(Number).catch(1)),
});

/** Membaca filter dari URL. Nilai tidak valid diganti nilai bawaan, bukan menjadi galat. */
export function parseLombaFilter(params: RawSearchParams): LombaFilter {
  const p = schema.parse(params);
  return {
    query: p.q,
    educationLevels: p.jenjang,
    fields: p.bidang,
    feeType: p.biaya,
    format: p.format,
    provinceCode: p.provinsi,
    participation: p.peserta,
    page: p.page,
  };
}

/** Kebalikan dari parseLombaFilter. Nilai bawaan tidak ditulis agar URL tetap pendek. */
export function filterToSearchParams(filter: LombaFilter): URLSearchParams {
  const params = new URLSearchParams();
  const set = (key: string, value: string | null) => value && params.set(key, value);
  set("q", filter.query);
  set("jenjang", filter.educationLevels.join(","));
  set("bidang", filter.fields.join(","));
  set("biaya", filter.feeType);
  set("format", filter.format);
  set("provinsi", filter.provinceCode);
  set("peserta", filter.participation);
  set("page", filter.page > 1 ? String(filter.page) : null);
  return params;
}

/** Mengubah filter dan selalu kembali ke halaman 1. */
export function changeFilter(filter: LombaFilter, change: Partial<Omit<LombaFilter, "page">>): LombaFilter {
  return { ...filter, ...change, page: 1 };
}

/**
 * Kata kunci untuk pencarian. "lomba" dan "kompetisi" dibuang karena berlaku untuk semua isi portal,
 * sehingga "lomba esai" tetap menemukan "Esai Nasional". `null` berarti tanpa kata kunci.
 */
export function searchKeywords(query: string): string | null {
  const specific = query.replace(/(?<![\p{L}\p{N}])(lomba|kompetisi)(?![\p{L}\p{N}])/giu, " ").replace(/\s+/g, " ").trim();
  return specific || null;
}
