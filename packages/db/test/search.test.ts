import { expect, test } from "vitest";
import { as, inRollback, type Tx } from "./setup";

const anon = { role: "anon" } as const;
const day = 86_400_000;
const inDays = (n: number) => new Date(Date.now() + n * day);

const add = (tx: Tx, slug: string, values: Record<string, unknown> = {}) =>
  tx`insert into lomba ${tx({
    slug, title: `Zxqlomba ${slug}`, publication_status: "published", open_to_students: true,
    registration_closes_at: inDays(5), ...values,
  })}`;

/** Slug lomba uji yang ditemukan; data lain di database lokal diabaikan. */
async function search(tx: Tx, args: { query?: string; levels?: string[]; fields?: string[]; participation?: string; province?: string; fee?: string; format?: string } = {}) {
  const rows = await as(tx, anon, (t) => t`
    select slug from search_lomba(${args.query ?? null}, ${args.levels ?? null}, ${args.fields ?? null},
      ${args.fee ?? null}, ${args.format ?? null}, ${args.province ?? null}, ${args.participation ?? null})
    where slug like 'uji-%' and slug not like 'uji-e2e-%' order by registration_closes_at, id`);
  return rows.map((row) => row.slug);
}

test("hanya lomba terbit yang sedang buka, tenggat terdekat lebih dulu", () =>
  inRollback(async (tx) => {
    await add(tx, "uji-lama", { registration_closes_at: inDays(9) });
    await add(tx, "uji-dekat", { registration_closes_at: inDays(1), registration_opens_at: inDays(-1) });
    await add(tx, "uji-tutup", { registration_closes_at: inDays(-1) });
    await add(tx, "uji-nanti", { registration_opens_at: inDays(1) });
    await add(tx, "uji-tanpa-tenggat", { registration_closes_at: null });
    await add(tx, "uji-belum-terbit", { publication_status: "pending" });
    expect(await search(tx)).toEqual(["uji-dekat", "uji-lama"]);
  }));

test("kata kunci mencakup penyelenggara, bidang, dan salah ketik", () =>
  inRollback(async (tx) => {
    await add(tx, "uji-a", { title: "Olimpiade Zxqfisika", organizer_name: "Himpunan Qwzpadma", fields: ["karya-tulis"] });
    for (const query of ["OLIMPIADE", "qwzpadma", "karya tulis", "zxqfiska"]) {
      expect(await search(tx, { query }), query).toEqual(["uji-a"]);
    }
    for (const query of ["renang", "!!!", "'", "%"]) expect(await search(tx, { query }), query).toEqual([]);
  }));

test("hasil yang hanya mirip tampil bila tidak ada yang cocok persis", () =>
  inRollback(async (tx) => {
    await add(tx, "uji-debat", { title: "Zxqdebat Zxqnasional" });
    await add(tx, "uji-esai", { title: "Esai Zxqnasional", registration_closes_at: inDays(6), province_code: "35" });
    expect(await search(tx, { query: "zxqdebat zxqnasional" })).toEqual(["uji-debat"]);
    // Kata kuncinya dikenal, jadi filter yang tidak cocok tidak memunculkan lomba lain.
    expect(await search(tx, { query: "zxqdebat zxqnasional", province: "35" })).toEqual([]);
    expect(await search(tx, { query: "zxqnasionall" })).toEqual(["uji-debat", "uji-esai"]);
  }));

test("semua filter dan kata kunci diterapkan bersama", () =>
  inRollback(async (tx) => {
    await add(tx, "uji-cocok", {
      title: "Zxqdebat Nasional", education_levels: ["s1", "d4"], fields: ["debat"], fee_type: "free",
      format: "offline", province_code: "35", participation: "both",
    });
    await add(tx, "uji-kosong", { title: "Zxqdebat Lain" });
    const all = { query: "zxqdebat", levels: ["s1"], fields: ["debat", "hukum"], fee: "free", format: "offline", province: "35", participation: "team" };
    expect(await search(tx, all)).toEqual(["uji-cocok"]);
    const mismatch = { query: "renang", levels: ["d3"], fields: ["seni"], fee: "paid", format: "online", province: "31" };
    for (const [key, value] of Object.entries(mismatch)) {
      expect(await search(tx, { ...all, [key]: value }), key).toEqual([]);
    }
    expect(await search(tx, { participation: "individual" })).toEqual(["uji-cocok"]);
  }));

test("persentil ke-95 di bawah 500 ms dengan 10.000 lomba", () =>
  inRollback(async (tx) => {
    await tx`insert into lomba (slug, title, organizer_name, fields, publication_status, open_to_students, registration_closes_at)
      select 'uji-' || n, 'Lomba ' || md5(n::text) || ' tingkat nasional', 'Universitas ' || md5((n % 500)::text),
        array[(array['debat', 'data', 'seni', 'riset'])[1 + n % 4]], 'published', true, now() + (n % 60 + 1) * interval '1 day'
      from generate_series(1, 10000) n`;
    await tx`analyze lomba`;
    const times: number[] = [];
    await as(tx, anon, async (t) => {
      for (let n = 0; n < 40; n++) {
        const query = [null, "nasional", "universitass", "debat nasional"][n % 4]!;
        const start = performance.now();
        // Bentuknya mengikuti kueri PostgREST. Kueri yang lebih sederhana tidak menangkap rencana lambat yang pernah terjadi.
        await t`with hasil as (
            select l.id, l.registration_closes_at from (
              select * from json_to_record(${t.json({ q: query })}::json)
                as _(q text, jenjang text[], bidang text[], biaya text, format text, provinsi text, peserta text) limit 1
            ) arg, lateral search_lomba(arg.q, arg.jenjang, arg.bidang, arg.biaya, arg.format, arg.provinsi, arg.peserta) l)
          select id, (select count(*) from hasil) from hasil order by registration_closes_at, id limit 20`;
        times.push(performance.now() - start);
      }
    });
    const p95 = times.sort((a, b) => a - b)[Math.ceil(times.length * 0.95) - 1]!;
    console.info(`p95 pencarian: ${Math.round(p95)} ms`);
    expect(p95).toBeLessThan(500);
  }), 60_000);
