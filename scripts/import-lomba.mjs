// Memasukkan data/lomba-awal.json sebagai draf "Belum terbit" untuk diperiksa admin.
// Aman dijalankan ulang: lomba yang sudah ada dilewati, sehingga suntingan admin tidak tertimpa.
// Pemakaian: npm run lomba:import
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { createJiti } from "jiti";

const root = fileURLToPath(new URL("..", import.meta.url));
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error("Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di apps/web/.env.local.");

// Aturan dan pemetaan kolom sama dengan formulir admin.
const jiti = createJiti(import.meta.url, { alias: { "@": `${root}apps/web` } });
const { lombaEditSchema, lombaSlug, uniqueSlug } = await jiti.import("@portal-lomba/domain");
const { toColumns } = await jiti.import("../apps/web/features/admin/columns.ts");

const unknown = Object.fromEntries(Object.keys(lombaEditSchema.shape).map((key) => [key, null]));
const { checkedAt, lomba } = JSON.parse(await readFile(`${root}data/lomba-awal.json`, "utf8"));
const entries = lomba.map(({ id, note, ...facts }) => {
  const parsed = lombaEditSchema.safeParse({ ...unknown, ...facts, publicationStatus: "pending" });
  if (!parsed.success) {
    throw new Error(`${facts.title}: ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
  }
  return { id, columns: { ...toColumns(parsed.data, null), last_verified_at: `${checkedAt}T00:00:00+07:00` } };
});

const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const check = ({ data, error }) => {
  if (error) throw new Error(`Database menolak: ${error.message}`);
  return data;
};
const existing = check(await db.from("lomba").select("id, slug"));
const ids = new Set(existing.map((row) => row.id));
const slugs = new Set(existing.map((row) => row.slug));

const counts = { baru: 0, "sudah ada": 0, "lewat tenggat": 0 };
for (const { id, columns } of entries) {
  if (!ids.has(id)) {
    if (columns.registration_closes_at < new Date()) {
      counts["lewat tenggat"]++;
      continue;
    }
    const slug = uniqueSlug(lombaSlug(columns.title, columns.edition_year), slugs);
    slugs.add(slug);
    check(await db.from("lomba").insert({ id, slug, ...columns }));
    counts.baru++;
  } else counts["sudah ada"]++;
  // Dijalankan juga untuk lomba yang sudah ada, agar impor yang terputus dapat dilanjutkan.
  check(await db.from("lomba_sources").upsert(
    { lomba_id: id, source_id: "laman-resmi", external_id: id, source_url: columns.official_url, content_hash: "" },
    { onConflict: "source_id,external_id", ignoreDuplicates: true },
  ));
}
console.log(`Impor ke ${SUPABASE_URL}:`, Object.entries(counts).map(([label, n]) => `${n} ${label}`).join(", "));
