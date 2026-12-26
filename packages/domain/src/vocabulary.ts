/** Nilai yang disimpan di database dan dipakai di URL. Jangan mengganti nama tanpa migrasi. */
export const EDUCATION_LEVELS = ["d3", "d4", "s1", "pascasarjana"] as const;
export const FORMATS = ["online", "offline", "hybrid"] as const;
export const FEE_TYPES = ["free", "paid"] as const;
export const PUBLICATION_STATUSES = ["pending", "published", "rejected", "archived"] as const;
export const PARTICIPATIONS = ["individual", "team", "both"] as const;

export const FIELDS = [
  "teknologi", "data", "sains", "riset", "karya-tulis", "bisnis", "desain", "seni", "bahasa",
  "debat", "hukum", "kesehatan", "sosial", "lingkungan", "olahraga", "lainnya",
] as const;

/** Kode wilayah Kemendagri. */
export const PROVINCES = {
  "11": "Aceh", "12": "Sumatera Utara", "13": "Sumatera Barat", "14": "Riau", "15": "Jambi",
  "16": "Sumatera Selatan", "17": "Bengkulu", "18": "Lampung", "19": "Kepulauan Bangka Belitung",
  "21": "Kepulauan Riau", "31": "DKI Jakarta", "32": "Jawa Barat", "33": "Jawa Tengah",
  "34": "DI Yogyakarta", "35": "Jawa Timur", "36": "Banten", "51": "Bali",
  "52": "Nusa Tenggara Barat", "53": "Nusa Tenggara Timur", "61": "Kalimantan Barat",
  "62": "Kalimantan Tengah", "63": "Kalimantan Selatan", "64": "Kalimantan Timur",
  "65": "Kalimantan Utara", "71": "Sulawesi Utara", "72": "Sulawesi Tengah",
  "73": "Sulawesi Selatan", "74": "Sulawesi Tenggara", "75": "Gorontalo", "76": "Sulawesi Barat",
  "81": "Maluku", "82": "Maluku Utara", "91": "Papua", "92": "Papua Barat",
  "93": "Papua Selatan", "94": "Papua Tengah", "95": "Papua Pegunungan", "96": "Papua Barat Daya",
} as const;
export type ProvinceCode = keyof typeof PROVINCES;
export const PROVINCE_CODES = Object.keys(PROVINCES) as [ProvinceCode, ...ProvinceCode[]];
