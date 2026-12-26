// Pemakaian: npm run scrape -- [--source=<id>] [--dry-run]
import { parseArgs } from "node:util";
import { connect } from "@portal-lomba/db";
import { createFetcher, readContactUrl } from "./core/fetcher";
import { formatReport } from "./core/report";
import { runSource } from "./core/runner";
import { createTransport } from "./core/transport";
import { adapters } from "./sources";

async function main(): Promise<boolean> {
  const { values } = parseArgs({ options: { source: { type: "string" }, "dry-run": { type: "boolean", default: false } } });
  const dryRun = values["dry-run"];
  const selected = adapters.filter((adapter) => !values.source || adapter.id === values.source);
  if (selected.length === 0) {
    const available = adapters.map((adapter) => adapter.id).join(", ") || "belum ada";
    throw new Error(values.source ? `Adapter "${values.source}" tidak ditemukan. Yang tersedia: ${available}.` : "Belum ada adapter sumber.");
  }
  const contactUrl = readContactUrl(process.env.SCRAPER_CONTACT_URL);
  if (!process.env.DATABASE_URL) throw new Error("Isi DATABASE_URL.");

  const transport = createTransport();
  let ok = true;
  for (const adapter of selected) {
    // Koneksi baru per sumber: satu sumber yang gagal tidak menghentikan yang lain.
    const { db, close } = connect(process.env.DATABASE_URL);
    try {
      const report = await runSource({ db, adapter, dryRun, fetcher: createFetcher({ hosts: adapter.hosts, contactUrl, transport }) });
      console.log(formatReport(report, dryRun));
      if (report.status === "failed" || report.status === "held") ok = false;
    } catch (error) {
      console.error(`${adapter.id}: GAGAL\n  ${error instanceof Error ? error.message : error}`);
      ok = false;
    } finally {
      await close();
    }
  }
  await transport.close();
  return ok;
}

main().then((ok) => void (process.exitCode = ok ? 0 : 1), (error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
