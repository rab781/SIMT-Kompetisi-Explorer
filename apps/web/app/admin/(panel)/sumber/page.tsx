import { Notice } from "@/components/ui/notice";
import { pageTitle, sectionTitle } from "@/components/ui/styles";
import { RUN_LABELS, SOURCE_LABELS } from "@/features/admin/labels";
import { listSources } from "@/features/admin/queries";
import { formatDate, formatDateTime } from "@/features/lomba/format";

export const metadata = { title: "Sumber" };

function Table({ label, head, rows }: { label: string; head: string[]; rows: { key: string | number; cells: (string | number)[] }[] }) {
  return (
    <div tabIndex={0} role="region" aria-label={label} className="overflow-x-auto">
      <table className="w-full min-w-2xl border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-input">{head.map((text) => <th key={text} scope="col" className="p-3">{text}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(({ key, cells }) => (
            <tr key={key} className="border-b border-border align-top">{cells.map((cell, index) => <td key={index} className="p-3">{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const checked = (at: string | null) => (at ? formatDate(new Date(at)) : "Belum");

export default async function SourcesPage() {
  const { sources, runs } = await listSources();
  return (
    <div className="space-y-10">
      <h1 className={pageTitle}>Sumber</h1>
      <Table
        label="Daftar sumber"
        head={["Nama", "Status", "Cara", "Robots ditinjau", "Ketentuan ditinjau"]}
        rows={sources.map((source) => ({
          key: source.id,
          cells: source.mode === "manual"
            ? [source.name, SOURCE_LABELS[source.status], "Diisi manual", "Tidak perlu", "Tidak perlu"]
            : [source.name, SOURCE_LABELS[source.status], source.mode.toUpperCase(), checked(source.robots_checked_at), checked(source.terms_checked_at)],
        }))}
      />
      <section aria-labelledby="proses">
        <h2 id="proses" className={`${sectionTitle} mb-3`}>50 proses terakhir</h2>
        {runs.length === 0 ? (
          <Notice title="Belum ada proses" as="h2"><p>Hasil pengambilan data akan tampil di sini setelah ada sumber otomatis yang aktif.</p></Notice>
        ) : (
          <Table
            label="Proses terakhir"
            head={["Sumber", "Mulai", "Selesai", "Status", "Ditemukan", "Diterima", "Ditolak", "Galat"]}
            rows={runs.map((run) => ({
              key: run.id,
              cells: [
                run.source.name, formatDateTime(new Date(run.started_at)), run.finished_at ? formatDateTime(new Date(run.finished_at)) : "Belum",
                RUN_LABELS[run.status], run.found, run.accepted, run.rejected, run.error_summary ?? "Tidak ada",
              ],
            }))}
          />
        )}
      </section>
    </div>
  );
}
