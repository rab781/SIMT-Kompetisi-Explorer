import {
  EDUCATION_LEVELS, FEE_TYPES, FIELDS, FORMATS, PARTICIPATIONS, PROVINCE_CODES, lombaStatus, studentEligibility,
} from "@portal-lomba/domain";
import { expect, test } from "vitest";
import { errorCode, inRollback, sql, type Tx } from "./setup";

const CHECK_VIOLATION = "23514";
const UNIQUE_VIOLATION = "23505";

test("lomba_status sama dengan lombaStatus untuk semua kombinasi waktu", async () => {
  const times = [
    null,
    ...["2026-10-01T00:00:00+07:00", "2026-10-30T23:59:59+07:00", "2026-10-31T00:00:00+07:00"].map((t) => new Date(t)),
  ];
  for (const opens of times) {
    for (const closes of times) {
      for (const now of times) {
        if (!now) continue;
        const [row] = await sql`select lomba_status(${opens}, ${closes}, ${now}) as status`;
        expect(row!.status, `${opens} | ${closes} | ${now}`).toBe(
          lombaStatus({ registrationOpensAt: opens, registrationClosesAt: closes }, now),
        );
      }
    }
  }
});

test.each([
  ["education_levels", EDUCATION_LEVELS],
  ["fields", FIELDS],
  ["fee_type", FEE_TYPES],
  ["format", FORMATS],
  ["participation", PARTICIPATIONS],
  ["province_code", PROVINCE_CODES],
])("daftar nilai %s sama dengan domain", async (column, expected) => {
  const [row] = await sql`
    select pg_get_constraintdef(oid) as definition from pg_constraint where conname = ${`lomba_${column}_values`}`;
  const values = [...String(row!.definition).matchAll(/'([^']+)'::text/g)].map((match) => match[1]);
  expect(values.sort()).toEqual([...expected].sort());
});

const insert = (tx: Tx, values: Record<string, unknown>) =>
  errorCode(tx, (s) => s`insert into lomba ${s({ slug: "uji-aturan", title: "Lomba Uji", ...values })}`);

test("syarat terbit sama dengan studentEligibility", () =>
  inRollback(async (tx) => {
    let n = 0;
    for (const openToStudents of [true, false, null]) {
      for (const levels of [[], ["s1" as const]]) {
        const code = await insert(tx, {
          slug: `uji-${n++}`, publication_status: "published", open_to_students: openToStudents, education_levels: levels,
        });
        const eligible = studentEligibility({ openToStudents, educationLevels: levels }) === "eligible";
        expect(code, `${openToStudents} ${levels}`).toBe(eligible ? null : CHECK_VIOLATION);
      }
    }
  }));

test.each([
  [{ registration_opens_at: "2026-02-01", registration_closes_at: "2026-01-01" }],
  [{ starts_at: "2026-02-01", ends_at: "2026-01-01" }],
  [{ fee_min: 2, fee_max: 1 }],
  [{ fee_type: "free", fee_min: 1 }],
  [{ team_min: 3, team_max: 2 }],
  [{ participation: "individual", team_max: 2 }],
  [{ official_url: "javascript:alert(1)" }],
  [{ slug: "Bukan Slug" }],
])("database menolak %j", (values) =>
  inRollback(async (tx) => expect(await insert(tx, values)).toBe(CHECK_VIOLATION)));

test("sumber otomatis tidak dapat aktif sebelum robots dan ketentuan ditinjau", () =>
  inRollback(async (tx) => {
    const base = { name: "Uji", base_url: "https://uji.test", mode: "html", status: "active" };
    const add = (values: object) => errorCode(tx, (s) => s`insert into sources ${s({ ...base, ...values })}`);
    expect(await add({ id: "a" })).toBe(CHECK_VIOLATION);
    expect(await add({ id: "b", robots_checked_at: "2026-01-01" })).toBe(CHECK_VIOLATION);
    expect(await add({ id: "c", robots_checked_at: "2026-01-01", terms_checked_at: "2026-01-01" })).toBeNull();
    expect(await add({ id: "d", mode: "manual" })).toBeNull();
  }));

test("ID eksternal yang sama dari satu sumber tidak dapat tersimpan dua kali", () =>
  inRollback(async (tx) => {
    await tx`insert into sources (id, name, base_url, mode) values ('uji', 'Uji', 'https://uji.test', 'manual')`;
    const [lomba] = await tx`insert into lomba (slug, title) values ('uji-ganda', 'Lomba Uji') returning id`;
    const add = () =>
      errorCode(tx, (s) => s`insert into lomba_sources (lomba_id, source_id, external_id, source_url, content_hash)
        values (${lomba!.id}, 'uji', '1', 'https://uji.test/1', 'x')`);
    expect(await add()).toBeNull();
    expect(await add()).toBe(UNIQUE_VIOLATION);
  }));

test("email kontak tidak dapat terselip di isi kiriman", () =>
  inRollback(async (tx) => {
    expect(await errorCode(tx, (s) => s`insert into submissions (kind, payload) values ('new', '{"contactEmail":"a@b.c"}')`))
      .toBe(CHECK_VIOLATION);
  }));

test("pencarian menemukan judul, penyelenggara, bidang, dan salah ketik ringan", () =>
  inRollback(async (tx) => {
    await tx`insert into lomba (slug, title, organizer_name, fields)
      values ('uji-cari', 'Olimpiade Zxqfisika', 'Himpunan Qwzpadma', ${["karya-tulis"]})`;
    const words = async (q: string) =>
      (await tx`select 1 from lomba where slug = 'uji-cari' and search_vector @@ websearch_to_tsquery('simple', ${q})`).length;
    const fuzzy = async (q: string) =>
      (await tx`select 1 from lomba where slug = 'uji-cari' and lower(${q}) <% search_text`).length;
    expect([await words("OLIMPIADE"), await words("qwzpadma"), await words("karya-tulis"), await words("renang")]).toEqual([1, 1, 1, 0]);
    expect([await fuzzy("olimpiadde"), await fuzzy("zxqfiska"), await fuzzy("renang")]).toEqual([1, 1, 0]);
  }));

test("pencarian dan urutan tenggat dapat memakai indeks", () =>
  inRollback(async (tx) => {
    await tx`set local enable_seqscan = off`;
    const plan = async (query: string) => JSON.stringify(await tx.unsafe(`explain (format json) ${query}`));
    expect(await plan("select id from lomba where search_vector @@ to_tsquery('simple', 'esai')")).toContain("lomba_search_vector_idx");
    expect(await plan("select id from lomba where 'esai' <% search_text")).toContain("lomba_search_text_trgm_idx");
    expect(await plan(`select id from lomba where publication_status = 'published'
      order by registration_closes_at, id limit 20`)).toContain("lomba_published_deadline_idx");
  }));

test("updated_at berubah saat isi lomba diedit, bukan saat hanya dicek ulang", () =>
  inRollback(async (tx) => {
    await tx`insert into lomba (slug, title, updated_at) values ('uji-waktu', 'Lomba Uji', '2020-01-01')`;
    const [checked] = await tx`update lomba set last_verified_at = now() where slug = 'uji-waktu' returning updated_at > '2021-01-01' as touched`;
    expect(checked!.touched).toBe(false);
    const [row] = await tx`update lomba set title = 'Lomba Baru' where slug = 'uji-waktu' returning updated_at > '2021-01-01' as touched`;
    expect(row!.touched).toBe(true);
  }));
