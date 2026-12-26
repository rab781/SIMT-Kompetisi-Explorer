import { searchKeywords, type LombaFilter } from "@portal-lomba/domain";
import { permanentRedirect } from "next/navigation";
import { cache } from "react";
import { publicDb } from "@/lib/supabase";

export const PAGE_SIZE = 20;
/** Galat PostgREST saat nomor halaman melewati hasil terakhir. */
const RANGE_NOT_SATISFIABLE = "PGRST103";

export const LOMBA_COLUMNS =
  "id, slug, title, summary, organizer_name, official_url, registration_opens_at, registration_closes_at, deadline_time_known, starts_at, ends_at, education_levels, fields, fee_type, fee_min, fee_max, format, province_code, participation, team_min, team_max, last_verified_at, organizer:organizers(id, name)";
const DETAIL_COLUMNS = `${LOMBA_COLUMNS}, sources:lomba_sources(source_url, source:sources(name))`;

export type Row = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  organizer_name: string | null;
  official_url: string | null;
  registration_opens_at: string | null;
  registration_closes_at: string | null;
  deadline_time_known: boolean;
  starts_at: string | null;
  ends_at: string | null;
  education_levels: LombaFilter["educationLevels"];
  fields: LombaFilter["fields"];
  fee_type: LombaFilter["feeType"];
  fee_min: number | null;
  fee_max: number | null;
  format: LombaFilter["format"];
  province_code: LombaFilter["provinceCode"];
  participation: "individual" | "team" | "both" | null;
  team_min: number | null;
  team_max: number | null;
  last_verified_at: string;
  organizer: { id: string; name: string } | null;
};
type DetailRow = Row & { sources: { source_url: string; source: { name: string } }[] };

const date = (value: string | null) => (value === null ? null : new Date(value));

export const toLomba = (row: Row) => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  summary: row.summary,
  organizerId: row.organizer?.id ?? null,
  organizerName: row.organizer?.name ?? row.organizer_name,
  officialUrl: row.official_url,
  registrationOpensAt: date(row.registration_opens_at),
  registrationClosesAt: date(row.registration_closes_at),
  deadlineTimeKnown: row.deadline_time_known,
  startsAt: date(row.starts_at),
  endsAt: date(row.ends_at),
  educationLevels: row.education_levels,
  fields: row.fields,
  feeType: row.fee_type,
  feeMin: row.fee_min,
  feeMax: row.fee_max,
  format: row.format,
  provinceCode: row.province_code,
  participation: row.participation,
  teamMin: row.team_min,
  teamMax: row.team_max,
  lastVerifiedAt: new Date(row.last_verified_at),
});
export type Lomba = ReturnType<typeof toLomba>;

const listOrNull = <T>(list: T[]) => (list.length > 0 ? list : null);

/** Lomba yang sedang buka. `total` bernilai null bila nomor halaman melewati hasil terakhir. */
export async function searchLomba(filter: LombaFilter, pageSize = PAGE_SIZE) {
  const { db, now } = await publicDb();
  const from = (filter.page - 1) * pageSize;
  const { data, count, error } = await db
    .rpc(
      "search_lomba",
      {
        p_query: searchKeywords(filter.query),
        p_education_levels: listOrNull(filter.educationLevels),
        p_fields: listOrNull(filter.fields),
        p_fee_type: filter.feeType,
        p_format: filter.format,
        p_province_code: filter.provinceCode,
        p_participation: filter.participation,
      },
      { count: "exact" },
    )
    .select(LOMBA_COLUMNS)
    .order("registration_closes_at")
    .order("id")
    .range(from, from + pageSize - 1);
  if (error?.code === RANGE_NOT_SATISFIABLE) return { items: [], total: null, now };
  if (error) throw new Error(`Pencarian lomba gagal: ${error.message}`);
  return { items: (data as unknown as Row[]).map(toLomba), total: count ?? 0, now };
}

/** Lomba terbit apa pun statusnya, atau null. Dipakai halaman dan metadatanya dalam satu permintaan. */
export const getLomba = cache(async (slug: string) => {
  const { db, now } = await publicDb();
  const { data, error } = await db.from("lomba").select(DETAIL_COLUMNS).eq("slug", slug).maybeSingle();
  if (error) throw new Error(`Detail lomba gagal dibaca: ${error.message}`);
  if (!data) {
    const merged = await db.rpc("merged_lomba_slug", { p_slug: slug });
    if (merged.error) throw new Error(`Alamat lomba gagal dibaca: ${merged.error.message}`);
    if (merged.data) permanentRedirect(`/lomba/${merged.data}`);
    return null;
  }
  const row = data as unknown as DetailRow;
  const sources = row.sources.map((item) => ({ name: item.source.name, url: item.source_url }));
  return { lomba: { ...toLomba(row), sources }, now };
});
export type LombaDetail = NonNullable<Awaited<ReturnType<typeof getLomba>>>["lomba"];

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Penyelenggara beserta semua lomba terbitnya, tenggat terbaru lebih dulu. */
export const getOrganizer = cache(async (id: string) => {
  if (!UUID.test(id)) return null;
  const { db, now } = await publicDb();
  const [organizer, lomba] = await Promise.all([
    db.from("organizers").select("id, name, website").eq("id", id).maybeSingle(),
    db
      .from("lomba")
      .select(LOMBA_COLUMNS)
      .eq("organizer_id", id)
      .order("registration_closes_at", { ascending: false, nullsFirst: false })
      .order("id"),
  ]);
  const error = organizer.error ?? lomba.error;
  if (error) throw new Error(`Penyelenggara gagal dibaca: ${error.message}`);
  if (!organizer.data) return null;
  return {
    organizer: organizer.data as { id: string; name: string; website: string | null },
    items: (lomba.data as unknown as Row[]).map(toLomba),
    now,
  };
});

/** Situs yang datanya sedang diambil otomatis, untuk halaman Tentang data. */
export async function listAutomaticSources() {
  const { db } = await publicDb();
  const { data, error } = await db
    .from("sources").select("name, base_url, terms_checked_at").eq("status", "active").neq("mode", "manual").order("name");
  if (error) throw new Error(`Daftar sumber gagal dibaca: ${error.message}`);
  return (data as { name: string; base_url: string; terms_checked_at: string }[]).map((row) => ({
    name: row.name, url: row.base_url, checkedAt: new Date(row.terms_checked_at),
  }));
}
