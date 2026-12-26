import type { Report } from "./runner";

const STATUS = { succeeded: "berhasil", failed: "GAGAL", held: "DITAHAN", skipped: "dilewati" };
const CHANGES = {
  created: "lomba baru, masuk tinjauan", unsure: "mungkin duplikat, masuk tinjauan", merged: "digabung ke lomba yang sudah ada",
  updated: "diperbarui", unchanged: "tidak berubah", expired: "dilewati karena tenggatnya sudah lewat",
};
/** Teks dari sumber tidak boleh membawa kode kendali ke terminal. */
const plain = (value: string) => value.replace(/\p{Cc}/gu, " ");

export function formatReport(report: Report, dryRun: boolean): string {
  const lines = [`${report.sourceId}: ${STATUS[report.status]}${dryRun ? " (uji coba, tidak ada yang disimpan)" : ""}`];
  if (report.message) lines.push(`  ${report.message}`);
  if (report.found) lines.push(`  Ditemukan ${report.found}, diterima ${report.accepted}, ditolak ${report.rejected.length}`);
  for (const [key, label] of Object.entries(CHANGES)) {
    const count = report.changes[key as keyof typeof CHANGES];
    if (count) lines.push(`    ${count} ${label}`);
  }
  if (report.rejected.length) lines.push("  Ditolak:", ...report.rejected.map(({ externalId, reason }) => `    ${externalId}: ${reason}`));
  return plain(lines.join("\u2028")).replaceAll("\u2028", "\n");
}
