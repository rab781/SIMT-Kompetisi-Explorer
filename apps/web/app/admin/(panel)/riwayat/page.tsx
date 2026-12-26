import { Notice } from "@/components/ui/notice";
import { pageTitle } from "@/components/ui/styles";
import { changedFields } from "@/features/admin/changes";
import { ACTION_LABELS, columnLabel, ENTITY_LABELS } from "@/features/admin/labels";
import { Pager, readPage } from "@/features/admin/pager";
import { listAudit } from "@/features/admin/queries";
import { formatDateTime } from "@/features/lomba/format";

export const metadata = { title: "Riwayat" };

export default async function AuditPage({ searchParams }: PageProps<"/admin/riwayat">) {
  const page = readPage((await searchParams).page);
  const { items, hasNext } = await listAudit(page);
  return (
    <>
      <h1 className={`${pageTitle} mb-6`}>Riwayat</h1>
      {items.length === 0 && <Notice title="Belum ada perubahan"><p>Setiap keputusan admin akan tercatat di sini.</p></Notice>}
      <ul className="divide-y divide-border">
        {items.map((log) => {
          const title = log.after?.title ?? log.before?.title ?? log.after?.name;
          return (
            <li key={log.id} className="py-4">
              <p className="font-semibold break-words">
                {log.actor}: {ACTION_LABELS[log.action]?.toLowerCase()} {ENTITY_LABELS[log.entity] ?? log.entity}
                {typeof title === "string" && ` “${title}”`}
              </p>
              <p className="text-sm text-muted-foreground">{formatDateTime(new Date(log.created_at))}</p>
              <details className="mt-1">
                <summary className="inline-flex min-h-9 cursor-pointer items-center font-semibold text-primary">Lihat perubahan</summary>
                <dl className="mt-2 space-y-2 text-sm">
                  {changedFields(log.before, log.after).map(({ field, from, to }) => (
                    <div key={field} className="break-words">
                      <dt className="font-semibold">{columnLabel(field)}</dt>
                      <dd>Sebelum: {from}</dd>
                      <dd>Sesudah: {to}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            </li>
          );
        })}
      </ul>
      <Pager path="/admin/riwayat" page={page} hasNext={hasNext} />
    </>
  );
}
