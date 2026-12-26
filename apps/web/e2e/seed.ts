import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";

/** Data buatan untuk test. Diawali kata khusus agar tidak tercampur dengan lomba asli. */
export const WORD = "Zxquji";
/** Kata untuk test yang menambah lomba, terpisah agar tidak mengubah jumlah hasil pencarian WORD. */
export const ADMIN_WORD = "Qxkirim";
export const ADMIN_EMAIL = "uji-e2e-admin@test.invalid";
export const USER_EMAIL = "uji-e2e-user@test.invalid";
export const SENDER_EMAIL = "uji-e2e-pengirim@test.invalid";
export const ORGANIZER_ID = "00000000-0000-4000-8000-00000000e2e0";
/** Server dengan database yang sengaja tidak terjangkau; harus sama dengan playwright.config.ts. */
export const BROKEN_PORT = 3218;
const SOURCE_ID = "uji-e2e";

const url = process.env.TEST_DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

const clean = async (sql: postgres.Sql) => {
  await sql`delete from audit_logs where actor_id in (select id from auth.users where email in ${sql([ADMIN_EMAIL, USER_EMAIL])})`;
  await sql`delete from submissions where contact_email = ${SENDER_EMAIL}`;
  await sql`delete from review_items where source_id = ${SOURCE_ID}`;
  await sql`delete from lomba where slug like 'uji-e2e-%' or title like ${`${ADMIN_WORD}%`}`;
  await sql`delete from organizers where id = ${ORGANIZER_ID} or name like ${`%${ADMIN_WORD}%`}`;
  await sql`delete from auth.users where email in ${sql([ADMIN_EMAIL, USER_EMAIL])}`;
  await sql`truncate private.submission_attempts`;
  await sql`delete from sources where id = ${SOURCE_ID}`;
};

export default async function seed() {
  if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("Test E2E hanya boleh berjalan pada database lokal.");
  }
  const sql = postgres(url, { max: 1 });
  const inDays = (n: number) => new Date(Date.now() + n * 86_400_000);
  const add = (values: Record<string, unknown>) =>
    sql`insert into lomba ${sql({ publication_status: "published", open_to_students: true, registration_closes_at: inDays(10), ...values })}`;

  await clean(sql);
  await sql`insert into organizers (id, name, website) values (${ORGANIZER_ID}, ${`Himpunan ${WORD}`}, 'https://himpunan.test')`;
  await sql`insert into sources (id, name, base_url, mode) values (${SOURCE_ID}, ${`Sumber ${WORD}`}, 'https://sumber.test', 'manual')`;

  await add({
    slug: "uji-e2e-lengkap", title: `${WORD} Esai Nasional`, organizer_id: ORGANIZER_ID, organizer_name: `Himpunan ${WORD}`,
    official_url: "https://lomba.test/esai", summary: "Lomba esai buatan untuk test.",
    registration_opens_at: inDays(-5), registration_closes_at: inDays(3), deadline_time_known: true,
    starts_at: inDays(20), ends_at: inDays(22), education_levels: ["s1", "d4"], fields: ["karya-tulis"],
    fee_type: "paid", fee_min: 50_000, fee_max: 100_000, format: "hybrid", province_code: "35",
    participation: "team", team_min: 2, team_max: 3,
  });
  await sql`insert into lomba_sources (lomba_id, source_id, external_id, source_url, content_hash)
    select id, ${SOURCE_ID}, '1', 'https://sumber.test/esai', 'x' from lomba where slug = 'uji-e2e-lengkap'`;
  await add({
    slug: "uji-e2e-minim", title: `${WORD} </script><b>Minim</b>`, registration_closes_at: null,
    last_verified_at: inDays(-15),
  });
  await add({
    slug: "uji-e2e-tutup", title: `${WORD} Sudah Lewat`, organizer_id: ORGANIZER_ID, registration_closes_at: inDays(-2),
  });
  await add({ slug: "uji-e2e-pending", title: `${WORD} Belum Terbit`, publication_status: "pending" });
  for (let n = 1; n <= 24; n++) {
    await add({ slug: `uji-e2e-debat-${n}`, title: `${WORD} Debat ${n}`, fields: ["debat"], fee_type: "free", registration_closes_at: inDays(10 + n) });
  }

  // Kata sandi acak per proses test, diteruskan ke worker lewat env.
  process.env.E2E_PASSWORD = randomUUID();
  const auth = createClient("http://127.0.0.1:54321", process.env.E2E_SECRET_KEY!, { auth: { persistSession: false } }).auth.admin;
  for (const email of [ADMIN_EMAIL, USER_EMAIL]) {
    const { data, error } = await auth.createUser({ email, password: process.env.E2E_PASSWORD, email_confirm: true });
    if (error) throw error;
    if (email === ADMIN_EMAIL) await sql`insert into admins (user_id, name) values (${data.user.id}, 'Penguji E2E')`;
  }
  // Setiap ukuran layar memakai pasangan duplikatnya sendiri karena keduanya berjalan bersamaan.
  for (const project of ["desktop", "ponsel"]) {
    for (const copy of ["asli", "ganda"]) {
      await add({ slug: `uji-e2e-${copy}-${project}`, title: `${ADMIN_WORD} Duplikat 2027 ${project}`, edition_year: 2027 });
    }
    await add({ slug: `uji-e2e-sumber-${project}`, title: `${ADMIN_WORD} Sumber ${project}`, publication_status: "pending" });
    await sql`insert into review_items (kind, lomba_id, source_id, payload) select 'new_lomba', id, ${SOURCE_ID},
      ${sql.json({ sourceUrl: `https://sumber.test/${project}`, deadlineText: "30 Oktober 2027" })} from lomba where slug = ${`uji-e2e-sumber-${project}`}`;
    await sql`insert into review_items (kind, source_id, payload) values ('source_drop', ${SOURCE_ID}, ${sql.json({ previous: 40, accepted: 12, project })})`;
    await add({ slug: `uji-e2e-hapus-${project}`, title: `${ADMIN_WORD} Hapus ${project}` });
  }

  return async () => {
    await clean(sql);
    await sql.end();
  };
}
