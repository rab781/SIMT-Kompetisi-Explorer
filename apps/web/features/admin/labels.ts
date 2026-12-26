import type { PUBLICATION_STATUSES } from "@portal-lomba/domain";
import type { ReviewItem } from "./queries";

export const PUBLICATION_LABELS: Record<(typeof PUBLICATION_STATUSES)[number], string> = {
  published: "Terbit", pending: "Belum terbit", rejected: "Ditolak", archived: "Diarsipkan",
};
export const SUBMISSION_LABELS = { new: "Kiriman lomba baru", correction: "Koreksi", removal: "Permintaan penghapusan" };
const REVIEW_LABELS = {
  new_lomba: "Lomba baru dari sumber", possible_duplicate: "Kemungkinan duplikat",
  source_drop: "Jumlah data sumber turun", submission: "Kiriman",
};
export const RUN_LABELS = { running: "Berjalan", succeeded: "Berhasil", failed: "Gagal", held: "Ditahan" };
export const SOURCE_LABELS = { active: "Aktif", paused: "Dijeda", blocked: "Diblokir sumber" };
export const ACTION_LABELS: Record<string, string> = { insert: "Menambah", update: "Mengubah", delete: "Menghapus" };
export const ENTITY_LABELS: Record<string, string> = {
  lomba: "lomba", organizers: "penyelenggara", sources: "sumber", lomba_sources: "asal lomba", review_items: "tinjauan",
};

const COLUMN_LABELS: Record<string, string> = {
  title: "judul", slug: "alamat", edition_year: "tahun edisi", organizer_id: "profil penyelenggara", organizer_name: "nama penyelenggara",
  official_url: "situs resmi", official_url_key: "kunci situs resmi", summary: "ringkasan", registration_opens_at: "pendaftaran dibuka",
  registration_closes_at: "tenggat", deadline_time_known: "jam tenggat diketahui", starts_at: "mulai pelaksanaan", ends_at: "selesai pelaksanaan",
  open_to_students: "menerima mahasiswa", education_levels: "jenjang", fields: "bidang", fee_type: "biaya", fee_min: "biaya terendah",
  fee_max: "biaya tertinggi", format: "format", province_code: "provinsi", participation: "jenis peserta", team_min: "anggota paling sedikit",
  team_max: "anggota paling banyak", publication_status: "status terbit", locked_fields: "nilai terkunci", last_verified_at: "terakhir dicek",
  merged_into: "digabung ke", status: "status", decided_at: "diputuskan pada", decided_by: "diputuskan oleh", name: "nama", website: "situs",
};
export const columnLabel = (column: string): string => COLUMN_LABELS[column] ?? column;

export const reviewLabel = (item: ReviewItem): string =>
  item.submission ? SUBMISSION_LABELS[item.submission.kind] : REVIEW_LABELS[item.kind];
export const reviewTitle = (item: ReviewItem): string => {
  const title = item.submission?.payload.title;
  return typeof title === "string" ? title : (item.lomba?.title ?? item.source?.name ?? "Tanpa judul");
};
