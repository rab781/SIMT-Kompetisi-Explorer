import type { EDUCATION_LEVELS, FEE_TYPES, FIELDS, FORMATS, LombaStatus, PARTICIPATIONS } from "@portal-lomba/domain";

type Labels<T extends readonly string[]> = Record<T[number], string>;

export const UNKNOWN = "Belum diketahui";

export const LEVEL_LABELS: Labels<typeof EDUCATION_LEVELS> = { d3: "D3", d4: "D4", s1: "S1", pascasarjana: "Pascasarjana" };
export const FEE_LABELS: Labels<typeof FEE_TYPES> = { free: "Gratis", paid: "Berbayar" };
export const FORMAT_LABELS: Labels<typeof FORMATS> = { online: "Daring", offline: "Luring", hybrid: "Daring dan luring" };
export const PARTICIPATION_LABELS: Labels<typeof PARTICIPATIONS> = { individual: "Individu", team: "Tim", both: "Individu atau tim" };
export const STATUS_LABELS: Record<LombaStatus, string> = {
  upcoming: "Belum dibuka",
  open: "Masih buka",
  closed: "Sudah ditutup",
  unknown: "Tenggat belum diketahui",
};
export const FIELD_LABELS: Labels<typeof FIELDS> = {
  teknologi: "Teknologi", data: "Data", sains: "Sains", riset: "Riset", "karya-tulis": "Karya tulis",
  bisnis: "Bisnis", desain: "Desain", seni: "Seni", bahasa: "Bahasa", debat: "Debat", hukum: "Hukum",
  kesehatan: "Kesehatan", sosial: "Sosial", lingkungan: "Lingkungan", olahraga: "Olahraga", lainnya: "Lainnya",
};
