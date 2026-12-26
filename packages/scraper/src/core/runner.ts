import { schema, type Database } from "@portal-lomba/db";
import { lombaDraftSchema, studentEligibility, type LombaDraft } from "@portal-lomba/domain";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import type { SourceAdapter, SourceRef } from "./adapter";
import { BlockedError, PageError, UnavailableError } from "./errors";
import type { Fetcher } from "./fetcher";
import { NO_CHANGES, saveDrafts, type Changes } from "./store";

const { reviewItems, scrapeRuns, sources } = schema;
/** Setelah sekian halaman berturut-turut gagal, sumber dianggap sedang bermasalah. */
const MAX_CONSECUTIVE_FAILURES = 3;

export type Rejection = { externalId: string; reason: string };
export type Report = {
  sourceId: string;
  status: "succeeded" | "failed" | "held" | "skipped";
  found: number;
  accepted: number;
  rejected: Rejection[];
  changes: Changes;
  message: string | null;
};
type Options = { db: Database; adapter: SourceAdapter; fetcher: Fetcher; dryRun?: boolean; now?: () => Date };
type Collected = Pick<Report, "found" | "rejected"> & { drafts: LombaDraft[] };

class DryRunRollback extends Error {}
const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Mengambil dan memvalidasi semua data. `result` diisi bertahap supaya hitungannya tetap ada bila proses gagal. */
async function collect(adapter: SourceAdapter, fetcher: Fetcher, result: Collected): Promise<void> {
  const refs = new Map<string, SourceRef>();
  let total: number | null = null;
  for await (const ref of adapter.discover({ get: fetcher.get, expectTotal: (value) => void (total = value) })) {
    refs.set(ref.externalId, ref);
    result.found = refs.size;
  }
  if (total !== null && total !== refs.size) {
    throw new Error(`Sumber menyebut ${total} data, tetapi hanya ${refs.size} ID unik yang diterima`);
  }

  let failures = 0;
  for (const ref of refs.values()) {
    const reject = (reason: string) => result.rejected.push({ externalId: ref.externalId, reason });
    let body: string;
    try {
      body = await fetcher.get(ref.url);
      failures = 0;
    } catch (error) {
      if (error instanceof PageError) {
        reject(error.message);
        continue;
      }
      if (!(error instanceof UnavailableError) || ++failures === MAX_CONSECUTIVE_FAILURES) throw error;
      reject(error.message);
      continue;
    }
    try {
      const parsed = lombaDraftSchema.safeParse({ ...adapter.parse(ref, body), externalId: ref.externalId, sourceUrl: ref.url });
      if (!parsed.success) reject(parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; "));
      else if (studentEligibility(parsed.data) === "ineligible") reject("Tidak menerima mahasiswa");
      else result.drafts.push(parsed.data);
    } catch (error) {
      reject(`Format halaman tidak dikenali: ${messageOf(error)}`);
    }
  }
  if (result.drafts.length === 0) throw new Error("Tidak ada data yang dapat dipakai; format sumber mungkin berubah");
}

/** Alasan penolakan dikelompokkan agar terbaca di halaman admin. */
export function summarize(rejected: readonly Rejection[]): string | null {
  const groups = new Map<string, string[]>();
  for (const { externalId, reason } of rejected) groups.set(reason, [...(groups.get(reason) ?? []), externalId]);
  const lines = [...groups]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 5)
    .map(([reason, ids]) => `${ids.length} ditolak: ${reason} (${ids.slice(0, 3).join(", ")}${ids.length > 3 ? ", …" : ""})`);
  if (groups.size > 5) lines.push(`dan ${groups.size - 5} alasan lain`);
  return lines.join(". ").slice(0, 1000) || null;
}

/** Mengembalikan jumlah sebelumnya bila hasil turun lebih dari 50% dan admin belum menyetujuinya. */
async function unapprovedDrop(tx: Database, sourceId: string, accepted: number): Promise<number | null> {
  const [last] = await tx.select().from(scrapeRuns)
    .where(and(eq(scrapeRuns.sourceId, sourceId), eq(scrapeRuns.status, "succeeded")))
    .orderBy(desc(scrapeRuns.startedAt), desc(scrapeRuns.id)).limit(1);
  if (!last || accepted * 2 >= last.accepted) return null;
  const [approval] = await tx.select({ id: reviewItems.id }).from(reviewItems).where(and(
    eq(reviewItems.sourceId, sourceId), eq(reviewItems.kind, "source_drop"), eq(reviewItems.status, "approved"),
    gt(reviewItems.decidedAt, last.finishedAt!),
  )).limit(1);
  return approval ? null : last.accepted;
}

export async function runSource({ db, adapter, fetcher, dryRun = false, now = () => new Date() }: Options): Promise<Report> {
  const sourceId = adapter.id;
  const collected: Collected = { found: 0, rejected: [], drafts: [] };
  const report = (status: Report["status"], message: string | null, changes: Changes = NO_CHANGES): Report => ({
    sourceId, status, message, changes, found: collected.found, accepted: collected.drafts.length, rejected: collected.rejected,
  });

  const [source] = await db.select().from(sources).where(eq(sources.id, sourceId));
  if (!source || source.mode === "manual") return report("skipped", "Sumber belum terdaftar sebagai sumber otomatis");
  if (!source.robotsCheckedAt || !source.termsCheckedAt) return report("skipped", "Robots dan ketentuan sumber belum ditinjau");
  if (source.status === "blocked" || (source.status !== "active" && !dryRun)) return report("skipped", `Status sumber: ${source.status}`);

  const lockKey = sql`hashtextextended(${`scrape:${sourceId}`}, 0)`;
  const [lock] = await db.execute<{ locked: boolean }>(sql`select pg_try_advisory_lock(${lockKey}) as locked`);
  if (!lock!.locked) return report("skipped", "Proses lain untuk sumber ini masih berjalan");

  let runId: number | null = null;
  const finish = (tx: Database, status: "succeeded" | "failed" | "held", errorSummary: string | null) =>
    tx.update(scrapeRuns).set({
      status, errorSummary, finishedAt: now(), found: collected.found, accepted: collected.drafts.length, rejected: collected.rejected.length,
    }).where(eq(scrapeRuns.id, runId!));

  try {
    if (!dryRun) {
      // Kunci sudah dipegang, jadi proses yang masih "berjalan" pasti terputus sebelum selesai.
      await db.update(scrapeRuns).set({ status: "failed", finishedAt: now(), errorSummary: "Proses terputus sebelum selesai" })
        .where(and(eq(scrapeRuns.sourceId, sourceId), eq(scrapeRuns.status, "running")));
      const [run] = await db.insert(scrapeRuns).values({ sourceId, startedAt: now() }).returning({ id: scrapeRuns.id });
      runId = run!.id;
    }
    await collect(adapter, fetcher, collected);

    let result: Report | null = null;
    try {
      await db.transaction(async (tx) => {
        const previous = await unapprovedDrop(tx, sourceId, collected.drafts.length);
        if (previous !== null) {
          const message = `Jumlah data turun dari ${previous} menjadi ${collected.drafts.length}; menunggu persetujuan admin`;
          result = report("held", message);
          if (!dryRun) {
            const [open] = await tx.select({ id: reviewItems.id }).from(reviewItems).where(and(
              eq(reviewItems.sourceId, sourceId), eq(reviewItems.kind, "source_drop"), eq(reviewItems.status, "open"))).limit(1);
            const payload = { previous, accepted: collected.drafts.length };
            if (open) await tx.update(reviewItems).set({ payload }).where(eq(reviewItems.id, open.id));
            else await tx.insert(reviewItems).values({ kind: "source_drop", sourceId, payload, createdAt: now() });
          }
        } else {
          result = report("succeeded", null, await saveDrafts(tx, sourceId, collected.drafts, now()));
        }
        // Uji coba memakai jalur yang sama lalu dibatalkan, sehingga laporannya sesuai dengan proses sungguhan.
        if (dryRun) throw new DryRunRollback();
        await finish(tx, result.status as "succeeded" | "held", result.status === "held" ? result.message : summarize(collected.rejected));
      });
    } catch (error) {
      if (!(error instanceof DryRunRollback)) throw error;
    }
    return result!;
  } catch (error) {
    // Galat Drizzle memuat isi query; sebabnya yang ringkas ada di `cause`.
    const message = messageOf(error instanceof Error && error.cause ? error.cause : error).slice(0, 1000);
    if (!dryRun && runId !== null) {
      if (error instanceof BlockedError) await db.update(sources).set({ status: "blocked" }).where(eq(sources.id, sourceId));
      await finish(db, "failed", message);
    }
    return report("failed", message);
  } finally {
    await db.execute(sql`select pg_advisory_unlock(${lockKey})`);
  }
}
