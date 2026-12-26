import Link from "next/link";
import { notFound } from "next/navigation";
import { TextField } from "@/components/ui/form-controls";
import { Notice } from "@/components/ui/notice";
import { button, link, pageTitle, sectionTitle } from "@/components/ui/styles";
import { columnLabel } from "@/features/admin/labels";
import { LombaEditor } from "@/features/admin/lomba-editor";
import { ResultMessage } from "@/features/admin/message";
import { getAdminLomba, similarLomba } from "@/features/admin/queries";
import { formatDateTime } from "@/features/lomba/format";

export const metadata = { title: "Ubah lomba" };

export default async function EditLombaPage({ params, searchParams }: PageProps<"/admin/lomba/[id]">) {
  const { id } = await params;
  const lomba = await getAdminLomba(id);
  if (!lomba) notFound();
  if (lomba.mergedInto) {
    return (
      <Notice as="h1" title="Lomba ini sudah digabung">
        <Link href={`/admin/lomba/${lomba.mergedInto}`} className={link}>Buka lomba tujuannya</Link>
      </Notice>
    );
  }
  const similar = await similarLomba(lomba, lomba.id);
  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <ResultMessage code={(await searchParams).pesan} />
        <h1 className={`${pageTitle} break-words`}>{lomba.title}</h1>
        <p className="mt-2 text-muted-foreground">Terakhir dicek {formatDateTime(lomba.lastVerifiedAt)}</p>
        {lomba.publicationStatus === "published" && (
          <Link href={`/lomba/${lomba.slug}`} className={`${link} mt-2 inline-block`}>Lihat halaman publik</Link>
        )}
      </div>
      {lomba.lockedFields.length > 0 && (
        <p className="bg-muted p-4">
          Nilai yang pernah dikoreksi admin dan tidak akan ditimpa data sumber: <strong>{lomba.lockedFields.map(columnLabel).join(", ")}</strong>
        </p>
      )}
      <LombaEditor lomba={lomba} submitLabel="Simpan perubahan" />

      <section aria-labelledby="gabung" className="border-t border-border pt-6">
        <h2 id="gabung" className={`${sectionTitle} mb-3`}>Gabungkan duplikat</h2>
        {similar.length > 0 && (
          <ul className="mb-4 space-y-2">
            {similar.map((other) => (
              <li key={other.id}>
                Mungkin sama:{" "}
                <Link href={`/admin/lomba/${id}/gabung?ke=${other.slug}`} className={link}>bandingkan dengan {other.title}</Link>
              </li>
            ))}
          </ul>
        )}
        <form action={`/admin/lomba/${id}/gabung`} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <TextField label="Alamat halaman lomba tujuan" name="ke" />
          </div>
          <button type="submit" className={button.outline}>Bandingkan</button>
        </form>
      </section>
    </div>
  );
}
