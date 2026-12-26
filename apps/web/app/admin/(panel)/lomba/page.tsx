import { PUBLICATION_STATUSES } from "@portal-lomba/domain";
import Link from "next/link";
import { SelectField, TextField } from "@/components/ui/form-controls";
import { Notice } from "@/components/ui/notice";
import { button, pageTitle } from "@/components/ui/styles";
import { PUBLICATION_LABELS } from "@/features/admin/labels";
import { Pager, readPage } from "@/features/admin/pager";
import { listLomba } from "@/features/admin/queries";
import { formatDeadline } from "@/features/lomba/format";
import { options } from "@/features/lomba/options";

export const metadata = { title: "Lomba" };

export default async function AdminLombaListPage({ searchParams }: PageProps<"/admin/lomba">) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const status = PUBLICATION_STATUSES.find((item) => item === params.status) ?? null;
  const page = readPage(params.page);
  const { items, hasNext } = await listLomba({ query, status, page });
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className={pageTitle}>Lomba</h1>
        <Link href="/admin/lomba/baru" className={button.primary}>Tambah lomba</Link>
      </div>
      <form className="mb-6 grid items-end gap-3 sm:grid-cols-[1fr_14rem_auto]">
        <TextField label="Judul" name="q" type="search" defaultValue={query} />
        <SelectField label="Status terbit" name="status" emptyLabel="Semua" defaultValue={status ?? ""} items={options(PUBLICATION_STATUSES, PUBLICATION_LABELS)} />
        <button type="submit" className={button.outline}>Cari</button>
      </form>
      {items.length === 0 ? (
        <Notice title="Tidak ada lomba yang cocok"><p>Ubah kata pencarian atau status, atau tambahkan lomba baru.</p></Notice>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {items.map((lomba) => (
            <li key={lomba.id} className="relative py-4 hover:bg-muted sm:px-3">
              <h2 className="text-lg font-bold break-words">
                <Link href={`/admin/lomba/${lomba.id}`} className="after:absolute after:inset-0 hover:underline">{lomba.title}</Link>
              </h2>
              <p>{lomba.mergedInto ? "Digabung ke lomba lain" : PUBLICATION_LABELS[lomba.publicationStatus]}</p>
              <p className="text-sm text-muted-foreground">Tenggat {formatDeadline(lomba.registrationClosesAt, lomba.deadlineTimeKnown)}</p>
            </li>
          ))}
        </ul>
      )}
      <Pager path="/admin/lomba" params={{ ...(query && { q: query }), ...(status && { status }) }} page={page} hasNext={hasNext} />
    </>
  );
}
