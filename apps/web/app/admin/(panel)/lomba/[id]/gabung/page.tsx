import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Notice } from "@/components/ui/notice";
import { link, pageTitle } from "@/components/ui/styles";
import { mergeLomba } from "@/features/admin/actions";
import { factRows } from "@/features/admin/lomba-facts";
import { getAdminLomba, getAdminLombaBySlug, isUuid } from "@/features/admin/queries";
import { slugFromInput } from "@/features/kiriman/slug-input";

export const metadata = { title: "Gabungkan lomba" };

export default async function MergePage({ params, searchParams }: PageProps<"/admin/lomba/[id]/gabung">) {
  const [{ id }, { ke, tinjauan }] = await Promise.all([params, searchParams]);
  const from = await getAdminLomba(id);
  if (!from || from.mergedInto) notFound();
  const into = typeof ke === "string" ? await getAdminLombaBySlug(slugFromInput(ke.trim())) : null;
  if (!into || into.id === from.id || into.mergedInto) {
    return (
      <Notice as="h1" title="Lomba tujuan tidak ditemukan">
        <p>Tempel alamat halaman lomba lain di portal ini.</p>
        <Link href={`/admin/lomba/${id}`} className={link}>Kembali</Link>
      </Notice>
    );
  }
  const target = factRows(into);
  return (
    <div className="space-y-6">
      <h1 className={pageTitle}>Gabungkan lomba</h1>
      <p className="max-w-prose">
        Semua sumber dipindahkan ke lomba yang dipertahankan, dan alamat duplikat dialihkan ke sana. Nilai lomba yang
        dipertahankan tidak berubah, jadi perbaiki dulu bila ada yang kurang.
      </p>
      <div tabIndex={0} role="region" aria-label="Perbandingan" className="overflow-x-auto">
        <table className="w-full min-w-xl border-collapse text-left">
          <thead>
            <tr className="border-b-2 border-input">
              <th scope="col" className="p-3"><span className="sr-only">Data</span></th>
              <th scope="col" className="p-3">Dipertahankan</th>
              <th scope="col" className="p-3">Duplikat, akan diarsipkan</th>
            </tr>
          </thead>
          <tbody>
            {factRows(from).map(([label, value], index) => {
              const kept = target[index]![1];
              return (
                <tr key={label} className={`border-b border-border align-top ${kept === value ? "" : "bg-muted"}`}>
                  <th scope="row" className="p-3 font-normal text-muted-foreground">{label}{kept === value ? "" : " (berbeda)"}</th>
                  <td className="p-3 break-words">{kept}</td>
                  <td className="p-3 break-words">{value}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-6">
        <ActionForm action={mergeLomba.bind(null, { fromId: from.id, intoId: into.id, reviewId: isUuid(tinjauan) ? tinjauan : null })}>
          <SubmitButton confirm="Gabungkan kedua lomba ini? Tindakan ini tidak dapat dibatalkan dari portal.">Gabungkan</SubmitButton>
        </ActionForm>
        <Link href={`/admin/lomba/${into.id}`} className={link}>Ubah lomba yang dipertahankan</Link>
        <Link href={`/admin/lomba/${into.id}/gabung?ke=${from.slug}`} className={link}>Tukar posisi</Link>
      </div>
    </div>
  );
}
