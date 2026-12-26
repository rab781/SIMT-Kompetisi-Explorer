import { decideMatch, deriveEditionYear, normalizeUrl, type PUBLICATION_STATUSES } from "@portal-lomba/domain";
import { LOMBA_COLUMNS, toLomba, type Lomba, type Row } from "@/features/lomba/queries";
import { requireAdmin } from "@/lib/session";
import type { RUN_LABELS, SOURCE_LABELS, SUBMISSION_LABELS } from "./labels";

export const ADMIN_PAGE_SIZE = 50;
const ADMIN_COLUMNS = `${LOMBA_COLUMNS}, open_to_students, publication_status, locked_fields, merged_into`;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];
type AdminRow = Row & {
  open_to_students: boolean | null;
  publication_status: PublicationStatus;
  locked_fields: string[];
  merged_into: string | null;
};
const toAdminLomba = (row: AdminRow) => ({
  ...toLomba(row),
  openToStudents: row.open_to_students,
  publicationStatus: row.publication_status,
  lockedFields: row.locked_fields,
  mergedInto: row.merged_into,
});
export type AdminLomba = ReturnType<typeof toAdminLomba>;

/** Data atau galat; pesan Supabase tidak memuat isi kiriman. */
function unwrap<T>(result: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (result.error) throw new Error(`Data admin gagal dibaca: ${result.error.message}`);
  return result.data as NonNullable<T>;
}
const rangeOf = (page: number) => [(page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE] as const;
/** Mengambil satu baris lebih banyak untuk mengetahui apakah ada halaman berikutnya. */
const pageOf = <T>(rows: T[]) => ({ items: rows.slice(0, ADMIN_PAGE_SIZE), hasNext: rows.length > ADMIN_PAGE_SIZE });

export type ReviewItem = {
  id: string;
  kind: "new_lomba" | "possible_duplicate" | "source_drop" | "submission";
  status: "open" | "approved" | "rejected";
  payload: Record<string, unknown>;
  created_at: string;
  lomba: { id: string; slug: string; title: string } | null;
  source: { name: string } | null;
  submission: {
    kind: keyof typeof SUBMISSION_LABELS;
    reference: string;
    contact_email: string | null;
    payload: Record<string, unknown>;
  } | null;
};
const REVIEW_COLUMNS =
  "id, kind, status, payload, created_at, lomba(id, slug, title), source:sources(name), submission:submissions(kind, reference, contact_email, payload)";

export async function openReviews(page: number) {
  const { db } = await requireAdmin();
  const result = await db.from("review_items").select(REVIEW_COLUMNS).eq("status", "open").order("created_at").order("id").range(...rangeOf(page));
  return pageOf(unwrap(result) as unknown as ReviewItem[]);
}

export async function getReview(id: string) {
  if (!isUuid(id)) return null;
  const { db } = await requireAdmin();
  const result = await db.from("review_items").select(REVIEW_COLUMNS).eq("id", id).maybeSingle();
  return unwrap(result) as unknown as ReviewItem | null;
}

export async function listLomba({ query, status, page }: { query: string; status: PublicationStatus | null; page: number }) {
  const { db } = await requireAdmin();
  let request = db.from("lomba").select(ADMIN_COLUMNS);
  // Karakter % dan _ dari pengguna dicari apa adanya.
  if (query) request = request.ilike("title", `%${query.replace(/[\\%_]/g, "\\$&")}%`);
  if (status) request = request.eq("publication_status", status);
  const rows = unwrap(await request.order("updated_at", { ascending: false }).order("id").range(...rangeOf(page)));
  return pageOf((rows as unknown as AdminRow[]).map(toAdminLomba));
}

async function findLomba(column: "id" | "slug", value: string): Promise<AdminLomba | null> {
  const { db } = await requireAdmin();
  const row = unwrap(await db.from("lomba").select(ADMIN_COLUMNS).eq(column, value).maybeSingle());
  return row ? toAdminLomba(row as unknown as AdminRow) : null;
}
export const getAdminLomba = async (id: string) => (isUuid(id) ? findLomba("id", id) : null);
export const getAdminLombaBySlug = (slug: string) => findLomba("slug", slug);

/** Lomba yang sama atau mungkin sama menurut aturan pencocokan di packages/domain. */
export async function similarLomba(target: Pick<Lomba, "title" | "officialUrl" | "registrationClosesAt">, excludeId?: string) {
  const { db } = await requireAdmin();
  const rows = unwrap(
    await db
      .rpc("admin_similar_lomba", { p_title: target.title, p_url_key: target.officialUrl && normalizeUrl(target.officialUrl) })
      .select(ADMIN_COLUMNS),
  );
  const withEdition = <T extends typeof target>(lomba: T) => ({
    ...lomba,
    editionYear: deriveEditionYear(lomba.title, lomba.registrationClosesAt),
  });
  return (rows as unknown as AdminRow[])
    .map(toAdminLomba)
    .filter((lomba) => lomba.id !== excludeId && decideMatch(withEdition(target), [withEdition(lomba)]).action !== "create");
}

export async function listOrganizers() {
  const { db } = await requireAdmin();
  return unwrap(await db.from("organizers").select("id, name, website").order("name").limit(1000)) as {
    id: string; name: string; website: string | null;
  }[];
}

export async function listSources() {
  const { db } = await requireAdmin();
  const [sources, runs] = await Promise.all([
    db.from("sources").select("id, name, mode, status, robots_checked_at, terms_checked_at").order("name"),
    db
      .from("scrape_runs")
      .select("id, started_at, finished_at, status, found, accepted, rejected, error_summary, source:sources(name)")
      .order("started_at", { ascending: false })
      .limit(ADMIN_PAGE_SIZE),
  ]);
  return {
    sources: unwrap(sources) as {
      id: string; name: string; mode: string; status: keyof typeof SOURCE_LABELS;
      robots_checked_at: string | null; terms_checked_at: string | null;
    }[],
    runs: unwrap(runs) as unknown as {
      id: number; started_at: string; finished_at: string | null; status: keyof typeof RUN_LABELS;
      found: number; accepted: number; rejected: number; error_summary: string | null; source: { name: string };
    }[],
  };
}

export async function listAudit(page: number) {
  const { db } = await requireAdmin();
  const [logs, admins] = await Promise.all([
    db.from("audit_logs").select("id, actor_id, action, entity, entity_id, before, after, created_at").order("id", { ascending: false }).range(...rangeOf(page)),
    db.from("admins").select("user_id, name"),
  ]);
  const names = new Map((unwrap(admins) as { user_id: string; name: string }[]).map((admin) => [admin.user_id, admin.name]));
  type Values = Record<string, unknown> | null;
  const rows = unwrap(logs) as {
    id: number; actor_id: string | null; action: string; entity: string; entity_id: string;
    before: Values; after: Values; created_at: string;
  }[];
  return pageOf(rows.map((row) => ({ ...row, actor: (row.actor_id && names.get(row.actor_id)) || "Admin yang sudah dihapus" })));
}
