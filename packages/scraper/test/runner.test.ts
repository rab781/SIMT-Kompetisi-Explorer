import { connect, schema, type Database } from "@portal-lomba/db";
import { normalizeUrl, parseIndonesianDate, type LombaFacts } from "@portal-lomba/domain";
import { and, eq, sql } from "drizzle-orm";
import { afterAll, expect, test } from "vitest";
import type { SourceAdapter } from "../src/core/adapter";
import { BlockedError, PageError, UnavailableError } from "../src/core/errors";
import { formatReport } from "../src/core/report";
import { runSource, type Report } from "../src/core/runner";

const url = process.env.TEST_DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) throw new Error("Test database hanya boleh berjalan pada database lokal.");
const main = connect(url);
const other = connect(url);
afterAll(() => Promise.all([main.close(), other.close()]));

const { lomba, lombaSources, reviewItems, scrapeRuns, sources } = schema;
const SOURCE = "uji-scraper";
const day = (n: number) => new Date(Date.UTC(2026, 0, n));

class Rollback extends Error {}
/** Setiap test berjalan dalam transaksi yang selalu dibatalkan. */
async function inRollback(run: (db: Database) => Promise<void>): Promise<void> {
  await main.db.transaction(async (tx) => {
    await tx.execute(sql`insert into sources (id, name, base_url, mode, status, robots_checked_at, terms_checked_at)
      values (${SOURCE}, 'Uji', 'https://uji.test', 'html', 'active', now(), now())`);
    await run(tx);
    throw new Rollback();
  }).catch((error: unknown) => {
    if (!(error instanceof Rollback)) throw error;
  });
}

const EMPTY: LombaFacts = {
  title: "", organizerName: null, officialUrl: null, summary: null, registrationOpensAt: null, registrationClosesAt: null,
  startsAt: null, endsAt: null, openToStudents: null, educationLevels: ["s1"], fields: [], feeType: null, feeMin: null, feeMax: null,
  format: null, provinceCode: null, participation: null, teamMin: null, teamMax: null,
};
type Page = Partial<LombaFacts> | Error | "rusak";
/** Judul dibuat tidak mirip satu sama lain agar tidak dianggap duplikat. */
const NAMES = ["Xqzvarn", "Wjkolpt", "Bhyrdun", "Fmucsge", "Zotpilq", "Gnevawk"];
const many = (count: number) => Object.fromEntries(NAMES.slice(0, count).map((name, i) => [`id-${i}`, { title: `${name} ${name.toLowerCase()}ia 2026` }]));

function scrape(db: Database, pages: Record<string, Page>, options: { at?: Date; total?: number; dryRun?: boolean; id?: string } = {}): Promise<Report> {
  const adapter: SourceAdapter = {
    id: options.id ?? SOURCE, hosts: ["uji.test"],
    async *discover(ctx) {
      if (options.total !== undefined) ctx.expectTotal(options.total);
      for (const id of Object.keys(pages)) yield { externalId: id, url: `https://uji.test/${id}` };
    },
    parse(ref) {
      const page = pages[ref.externalId]!;
      if (page === "rusak") throw new Error("judul tidak ditemukan");
      return { ...EMPTY, ...page };
    },
  };
  const get = async (address: string) => {
    const page = pages[new URL(address).pathname.slice(1)];
    if (page instanceof Error) throw page;
    return "";
  };
  return runSource({ db, adapter, fetcher: { get }, dryRun: options.dryRun, now: () => options.at ?? day(1) });
}
const one = async (db: Database, externalId = "a") => {
  const [row] = await db.select().from(lombaSources).innerJoin(lomba, eq(lomba.id, lombaSources.lombaId))
    .where(and(eq(lombaSources.sourceId, SOURCE), eq(lombaSources.externalId, externalId)));
  return row!;
};
const runs = (db: Database) => db.select().from(scrapeRuns).where(eq(scrapeRuns.sourceId, SOURCE)).orderBy(scrapeRuns.id);
const reviews = (db: Database) => db.select().from(reviewItems).where(eq(reviewItems.sourceId, SOURCE)).orderBy(reviewItems.createdAt);
const count = (db: Database) => db.$count(lomba);

test("lomba baru tersimpan belum terbit dan masuk tinjauan; proses kedua tidak membuat data ganda", () => inRollback(async (db) => {
  const pages = { a: { title: "Lomba Xqzvarn 2026", registrationClosesAt: parseIndonesianDate("30 Oktober 2026") } };
  expect(await scrape(db, pages)).toMatchObject({ status: "succeeded", found: 1, accepted: 1, changes: { created: 1 } });
  const before = await count(db);
  expect(await scrape(db, pages, { at: day(2) })).toMatchObject({ changes: { created: 0, unchanged: 1 } });
  expect(await count(db)).toBe(before);
  const row = await one(db);
  expect(row.lomba).toMatchObject({ slug: "lomba-xqzvarn-2026", editionYear: 2026, publicationStatus: "pending", lastVerifiedAt: day(2) });
  expect(row.lomba_sources).toMatchObject({ firstSeenAt: day(1), lastSeenAt: day(2) });
  expect(await reviews(db)).toMatchObject([{ kind: "new_lomba", payload: { deadlineText: "30 Oktober 2026" } }]);
  expect((await runs(db)).map((run) => run.status)).toEqual(["succeeded", "succeeded"]);
}));

test("perubahan disimpan tanpa menimpa kelompok nilai yang dikunci admin atau nilai yang hilang dari sumber", () => inRollback(async (db) => {
  await scrape(db, { a: { title: "Lomba Xqzvarn 2026", organizerName: "Himpunan A", feeType: "paid", feeMin: 50_000, format: "online" } });
  const { lomba: { id } } = await one(db);
  await db.update(lomba).set({ feeMin: 75_000, lockedFields: ["fee_min"] }).where(eq(lomba.id, id));
  const report = await scrape(db, { a: { title: "Lomba Xqzvarn 2026", organizerName: "Himpunan B", feeType: "free", format: null } });
  expect(report.changes.updated).toBe(1);
  expect((await one(db)).lomba).toMatchObject({ organizerName: "Himpunan B", feeType: "paid", feeMin: 75_000, format: "online" });
}));

test("lomba yang hilang dari sumber tidak dihapus dan last_seen_at berhenti", () => inRollback(async (db) => {
  const pages = many(3);
  await scrape(db, pages);
  await scrape(db, many(2), { at: day(2) });
  expect((await one(db, "id-2")).lomba_sources.lastSeenAt).toEqual(day(1));
  expect((await one(db, "id-1")).lomba_sources.lastSeenAt).toEqual(day(2));
}));

test("URL resmi dan edisi sama digabung, dan isi lomba tetap mengikuti sumber pertamanya", () => inRollback(async (db) => {
  const [existing] = await db.insert(lomba).values({
    slug: "uji-asli", title: "Kompetisi Asli 2026", editionYear: 2026, officialUrl: "https://asli.test/lomba", officialUrlKey: normalizeUrl("https://asli.test/lomba"), lastVerifiedAt: day(1),
  }).returning();
  await db.insert(lombaSources).values({ lombaId: existing!.id, sourceId: "laman-resmi", externalId: "uji-asli", sourceUrl: "https://asli.test/lomba", contentHash: "", firstSeenAt: day(1) });
  const page = (summary: string) => ({ a: { title: "Nama Lain Sekali 2026", officialUrl: "https://asli.test/lomba/?utm_source=x", summary } });
  expect((await scrape(db, page("satu"), { at: day(2) })).changes).toMatchObject({ merged: 1, created: 0 });
  await scrape(db, page("dua"), { at: day(3) });
  const row = await one(db);
  expect(row.lomba).toMatchObject({ id: existing!.id, title: "Kompetisi Asli 2026", summary: null, lastVerifiedAt: day(1) });
  expect(row.lomba_sources.lastSeenAt).toEqual(day(3));
  expect(await reviews(db)).toEqual([]);
}));

test("judul mirip masuk tinjauan duplikat, juga di dalam proses yang sama", () => inRollback(async (db) => {
  const report = await scrape(db, { a: { title: "Olimpiade Xqzvarn 2026" }, b: { title: "Olimpiade Xqzvarn 2026" } });
  expect(report.changes).toMatchObject({ created: 1, unsure: 1 });
  expect((await one(db, "b")).lomba.slug).toBe("olimpiade-xqzvarn-2026-2");
  expect((await reviews(db)).map((item) => item.kind).sort()).toEqual(["new_lomba", "possible_duplicate"]);
}));

test("lomba baru yang tenggatnya sudah lewat tidak disimpan", () => inRollback(async (db) => {
  const report = await scrape(db, { a: { title: "Lomba Lama 2025", registrationClosesAt: parseIndonesianDate("1 Oktober 2025") } });
  expect(report).toMatchObject({ status: "succeeded", accepted: 1, changes: { expired: 1, created: 0 } });
}));

test("data tidak valid ditolak dengan alasan, sisanya disimpan", () => inRollback(async (db) => {
  const report = await scrape(db, {
    ...many(2), pendek: { title: "x" }, rusak: "rusak", sma: { title: "Lomba Khusus SMA", openToStudents: false, educationLevels: [] },
    larang: new PageError("Dilarang robots.txt: /larang"),
  });
  expect(report).toMatchObject({ status: "succeeded", found: 6, accepted: 2 });
  expect(Object.fromEntries(report.rejected.map((item) => [item.externalId, item.reason]))).toEqual({
    pendek: "title: Isi minimal 3 karakter", rusak: "Format halaman tidak dikenali: judul tidak ditemukan",
    sma: "Tidak menerima mahasiswa", larang: "Dilarang robots.txt: /larang",
  });
  const [run] = await runs(db);
  expect(run).toMatchObject({ found: 6, accepted: 2, rejected: 4 });
  expect(run!.errorSummary).toContain("1 ditolak: Tidak menerima mahasiswa (sma)");
}));

test.each<[string, Record<string, Page>, number | undefined, string]>([
  ["jumlah total berbeda", many(2), 3, "menyebut 3 data"],
  ["sumber kosong", {}, undefined, "Tidak ada data"],
  ["format berubah total", { a: "rusak", b: "rusak" }, undefined, "Tidak ada data"],
  ["sumber mati", { a: new UnavailableError("x"), b: new UnavailableError("x"), c: new UnavailableError("tidak dapat dijangkau"), ...many(2) }, undefined, "tidak dapat dijangkau"],
])("%s menggagalkan proses dan mempertahankan data lama", (_, pages, total, message) => inRollback(async (db) => {
  await scrape(db, many(1));
  const before = await count(db);
  const report = await scrape(db, pages, { total });
  expect(report.status).toBe("failed");
  expect(report.message).toContain(message);
  expect(await count(db)).toBe(before);
  expect((await runs(db)).at(-1)).toMatchObject({ status: "failed", errorSummary: report.message });
}));

test("sumber yang menolak akses ditandai blocked dan tidak dijalankan lagi", () => inRollback(async (db) => {
  expect((await scrape(db, { ...many(1), b: new BlockedError("uji.test menolak akses (403)") })).status).toBe("failed");
  const [source] = await db.select().from(sources).where(eq(sources.id, SOURCE));
  expect(source!.status).toBe("blocked");
  expect(await scrape(db, many(1))).toMatchObject({ status: "skipped", message: "Status sumber: blocked" });
}));

test("penurunan lebih dari 50% ditahan sampai admin menyetujuinya", () => inRollback(async (db) => {
  await scrape(db, many(6));
  expect((await scrape(db, many(3), { at: day(2) })).status).toBe("succeeded");
  expect(await scrape(db, many(1), { at: day(3) })).toMatchObject({ status: "held", accepted: 1 });
  await scrape(db, many(1), { at: day(4) });
  const drops = (await reviews(db)).filter((item) => item.kind === "source_drop");
  expect(drops).toMatchObject([{ status: "open", payload: { previous: 3, accepted: 1 } }]);
  expect((await one(db, "id-0")).lomba_sources.lastSeenAt).toEqual(day(2));
  await db.update(reviewItems).set({ status: "approved", decidedAt: day(5) }).where(eq(reviewItems.id, drops[0]!.id));
  expect((await scrape(db, many(1), { at: day(6) })).status).toBe("succeeded");
}));

test("galat saat menyimpan membatalkan semua perubahan", () => inRollback(async (db) => {
  await db.execute(sql`create function pg_temp.gagal() returns trigger language plpgsql as
    $$ begin if new.external_id = 'id-1' then raise exception 'galat buatan'; end if; return new; end $$`);
  await db.execute(sql`create trigger uji_gagal before insert on public.lomba_sources for each row execute function pg_temp.gagal()`);
  const before = await count(db);
  expect(await scrape(db, many(3))).toMatchObject({ status: "failed", message: "galat buatan" });
  expect(await count(db)).toBe(before);
  expect(await reviews(db)).toEqual([]);
  expect(await runs(db)).toMatchObject([{ status: "failed", errorSummary: "galat buatan" }]);
}));

test("uji coba melaporkan hal yang sama tanpa menyimpan apa pun, juga untuk sumber yang dijeda", () => inRollback(async (db) => {
  await db.update(sources).set({ status: "paused" }).where(eq(sources.id, SOURCE));
  const before = await count(db);
  const pages = { ...many(2), rusak: "rusak" as const };
  expect((await scrape(db, pages)).status).toBe("skipped");
  const trial = await scrape(db, pages, { dryRun: true });
  expect([await count(db), await runs(db), await reviews(db)]).toEqual([before, [], []]);
  await scrape(db, { a: new BlockedError("403") }, { dryRun: true });
  await db.update(sources).set({ status: "active" }).where(eq(sources.id, SOURCE));
  expect(await scrape(db, pages)).toEqual(trial);
  expect(formatReport(trial, true)).toBe([
    "uji-scraper: berhasil (uji coba, tidak ada yang disimpan)", "  Ditemukan 3, diterima 2, ditolak 1", "    2 lomba baru, masuk tinjauan",
    "  Ditolak:", "    rusak: Format halaman tidak dikenali: judul tidak ditemukan",
  ].join("\n"));
}));

test("sumber tak dikenal, manual, atau belum ditinjau dilewati", () => inRollback(async (db) => {
  expect((await scrape(db, many(1), { id: "tidak-ada" })).status).toBe("skipped");
  expect((await scrape(db, many(1), { id: "laman-resmi" })).status).toBe("skipped");
  await db.update(sources).set({ status: "paused", termsCheckedAt: null }).where(eq(sources.id, SOURCE));
  expect((await scrape(db, many(1), { dryRun: true })).message).toContain("belum ditinjau");
}));

test("dua proses untuk sumber yang sama tidak berjalan bersamaan, dan kunci dilepas setelah selesai", () => inRollback(async (db) => {
  const key = sql`hashtextextended(${`scrape:${SOURCE}`}, 0)`;
  await other.db.execute(sql`select pg_advisory_lock(${key})`);
  try {
    expect(await scrape(db, many(1))).toMatchObject({ status: "skipped", message: expect.stringContaining("masih berjalan") });
  } finally {
    await other.db.execute(sql`select pg_advisory_unlock(${key})`);
  }
  expect((await scrape(db, many(1))).status).toBe("succeeded");
  const [free] = await other.db.execute<{ ok: boolean }>(sql`select pg_try_advisory_lock(${key}) as ok, pg_advisory_unlock(${key})`);
  expect(free!.ok).toBe(true);
}));

test("proses yang terputus ditutup oleh proses berikutnya", () => inRollback(async (db) => {
  await db.insert(scrapeRuns).values({ sourceId: SOURCE, startedAt: day(1) });
  await scrape(db, many(1), { at: day(2) });
  expect(await runs(db)).toMatchObject([{ status: "failed", errorSummary: "Proses terputus sebelum selesai" }, { status: "succeeded" }]);
}));
