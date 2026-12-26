import { isHttpUrl } from "@portal-lomba/domain";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Facts } from "@/components/ui/facts";
import { Notice } from "@/components/ui/notice";
import { link, pageTitle, sectionTitle } from "@/components/ui/styles";
import { attachSubmission, resolveReview } from "@/features/admin/actions";
import { reviewLabel, reviewTitle } from "@/features/admin/labels";
import { LombaEditor } from "@/features/admin/lomba-editor";
import { getAdminLomba, getReview, similarLomba, type AdminLomba } from "@/features/admin/queries";
import { formatDateTime, formatDeadline } from "@/features/lomba/format";
import { payloadToFormSource } from "@/features/lomba/lomba-form";

export const metadata = { title: "Tinjauan" };

const asText = (value: unknown) => (typeof value === "string" && value ? value : null);

function Similar({ items, action }: { items: AdminLomba[]; action: (lomba: AdminLomba) => ReactNode }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="serupa">
      <h2 id="serupa" className={`${sectionTitle} mb-3`}>Mungkin sama dengan lomba ini</h2>
      <ul className="divide-y divide-border border-y border-border">
        {items.map((lomba) => (
          <li key={lomba.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0">
              <Link href={`/admin/lomba/${lomba.id}`} className={link}>{lomba.title}</Link>
              <p className="text-sm text-muted-foreground">
                {lomba.organizerName ?? "Penyelenggara belum diketahui"}. Tenggat {formatDeadline(lomba.registrationClosesAt, lomba.deadlineTimeKnown)}
              </p>
            </div>
            {action(lomba)}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function ReviewPage({ params }: PageProps<"/admin/tinjauan/[id]">) {
  const { id } = await params;
  const item = await getReview(id);
  if (!item) notFound();
  if (item.status !== "open") {
    return (
      <Notice as="h1" title="Tinjauan ini sudah diputuskan">
        <Link href="/admin" className={link}>Kembali ke daftar tinjauan</Link>
      </Notice>
    );
  }

  const { submission } = item;
  const isNew = submission?.kind === "new";
  const isRemoval = submission?.kind === "removal";
  const source = isNew ? payloadToFormSource(submission.payload) : null;
  const lomba = item.lomba ? await getAdminLomba(item.lomba.id) : null;
  const target = source ?? (submission ? null : lomba);
  const similar = target ? await similarLomba(target, lomba?.id) : [];
  const evidence = asText(submission?.payload.evidenceUrl);
  const sourceUrl = asText(item.payload.sourceUrl);
  const resolve = (approve: boolean, archive = false) => resolveReview.bind(null, { reviewId: id, approve, archive });

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <p className="font-semibold text-muted-foreground">{reviewLabel(item)}</p>
        <h1 className={`${pageTitle} break-words`}>{reviewTitle(item)}</h1>
      </div>
      <Facts
        items={[
          ["Masuk", formatDateTime(new Date(item.created_at))],
          ...(submission
            ? ([["Nomor kiriman", submission.reference], ["Email pengirim", submission.contact_email ?? "Sudah dihapus"]] as [string, ReactNode][])
            : []),
          ...(asText(submission?.payload.message)
            ? ([["Pesan", <span key="pesan" className="whitespace-pre-wrap">{asText(submission?.payload.message)}</span>]] as [string, ReactNode][])
            : []),
          ...(evidence
            ? ([["Bukti", isHttpUrl(evidence) ? <a key="bukti" href={evidence} rel="noopener noreferrer nofollow" className={`${link} break-all`}>{evidence}</a> : evidence]] as [string, ReactNode][])
            : []),
          ...(item.kind === "source_drop"
            ? ([["Jumlah data", `Turun dari ${Number(item.payload.previous)} menjadi ${Number(item.payload.accepted)}`]] as [string, ReactNode][])
            : []),
          ...(sourceUrl && isHttpUrl(sourceUrl)
            ? ([["Halaman sumber", <a key="sumber" href={sourceUrl} rel="noopener noreferrer nofollow" className={`${link} break-all`}>{sourceUrl}</a>]] as [string, ReactNode][])
            : []),
          ...(asText(item.payload.deadlineText) ? ([["Tenggat di sumber", asText(item.payload.deadlineText)]] as [string, ReactNode][]) : []),
          ...(lomba
            ? ([["Lomba terkait", <Link key="lomba" href={`/admin/lomba/${lomba.id}`} className={link}>{lomba.title}</Link>]] as [string, ReactNode][])
            : []),
        ]}
      />

      <Similar
        items={similar}
        action={(other) =>
          isNew ? (
            <ActionForm action={attachSubmission.bind(null, { reviewId: id, lombaId: other.id })}>
              <SubmitButton variant="outline" confirm={`Gabungkan kiriman ini ke "${other.title}"? Kiriman tidak akan menjadi lomba baru.`}>
                Gabungkan ke lomba ini
              </SubmitButton>
            </ActionForm>
          ) : (
            <Link href={`/admin/lomba/${lomba!.id}/gabung?ke=${other.slug}&tinjauan=${id}`} className={link}>Bandingkan</Link>
          )
        }
      />

      {isRemoval ? (
        <ActionForm action={resolve(true, true)}>
          <SubmitButton confirm="Setujui dan arsipkan lomba ini? Lomba tidak lagi tampil di portal.">Setujui dan arsipkan lomba</SubmitButton>
        </ActionForm>
      ) : source || lomba ? (
        <LombaEditor source={source ?? undefined} lomba={lomba ?? undefined} reviewId={id} submitLabel="Simpan dan setujui" />
      ) : (
        <ActionForm action={resolve(true)}>
          <SubmitButton>{item.kind === "source_drop" ? "Setujui penurunan" : "Setujui"}</SubmitButton>
        </ActionForm>
      )}

      <div className="border-t border-border pt-6">
        <ActionForm action={resolve(false)}>
          <SubmitButton variant="outline" confirm="Tolak tinjauan ini? Keputusan tidak dapat dibatalkan.">Tolak</SubmitButton>
        </ActionForm>
      </div>
    </div>
  );
}
