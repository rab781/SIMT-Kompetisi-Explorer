import { isHttpUrl, isStale, lombaStatus } from "@portal-lomba/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Facts } from "@/components/ui/facts";
import { button, link, page, pageTitle, sectionTitle } from "@/components/ui/styles";
import { eventJsonLd } from "@/features/lomba/event-json-ld";
import {
  daysLeftText, formatDate, formatDateRange, formatDateTime, formatDeadline, formatFee, formatList, formatLocation,
  formatParticipation,
} from "@/features/lomba/format";
import { FIELD_LABELS, FORMAT_LABELS, LEVEL_LABELS, STATUS_LABELS, UNKNOWN } from "@/features/lomba/labels";
import { getLomba } from "@/features/lomba/queries";
import { absoluteUrl } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/lomba/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const found = await getLomba(slug);
  if (!found) notFound();
  const { title, summary, organizerName, registrationClosesAt, deadlineTimeKnown } = found.lomba;
  const description = [
    summary,
    organizerName && `Penyelenggara: ${organizerName}.`,
    `Tenggat pendaftaran: ${formatDeadline(registrationClosesAt, deadlineTimeKnown)}.`,
  ].filter(Boolean).join(" ");
  const url = `/lomba/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "article", locale: "id_ID" },
    twitter: { card: "summary", title, description },
  };
}

export default async function LombaPage({ params }: PageProps<"/lomba/[slug]">) {
  const { slug } = await params;
  const found = await getLomba(slug);
  if (!found) notFound();
  const { lomba, now } = found;
  const status = lombaStatus(lomba, now);
  const closesAt = lomba.registrationClosesAt;
  const officialUrl = lomba.officialUrl && isHttpUrl(lomba.officialUrl) ? lomba.officialUrl : null;

  return (
    <article className={`${page} grid gap-8 lg:grid-cols-[1fr_20rem] lg:gap-12`}>
      <script type="application/ld+json">{eventJsonLd(lomba, absoluteUrl(`/lomba/${slug}`))}</script>

      <header className="lg:col-span-2">
        <h1 className={`${pageTitle} max-w-4xl break-words`}>{lomba.title}</h1>
        <p className="mt-2 text-lg text-muted-foreground">{lomba.organizerName ?? "Penyelenggara belum diketahui"}</p>
        {lomba.summary && <p className="mt-4 max-w-prose text-lg">{lomba.summary}</p>}
      </header>

      <aside aria-label="Pendaftaran" className="space-y-4 self-start lg:order-last">
        <div className={`rounded-lg p-5 ${status === "open" ? "bg-deadline" : "bg-muted"}`}>
          <p className="text-2xl font-extrabold">{STATUS_LABELS[status]}</p>
          {status === "open" && closesAt && <p className="text-lg font-semibold">{daysLeftText(closesAt, now)}</p>}
          {status === "upcoming" && <p className="mt-2">Dibuka {formatDate(lomba.registrationOpensAt)}</p>}
          {closesAt && <p className="mt-2">Tenggat: {formatDeadline(closesAt, lomba.deadlineTimeKnown)}</p>}
        </div>
        {officialUrl && (
          <a href={officialUrl} rel="noopener noreferrer nofollow" className={`${button.primary} w-full`}>
            Buka situs resmi
          </a>
        )}
      </aside>

      <div className="min-w-0 space-y-8">
        {isStale(lomba.lastVerifiedAt, now) && (
          <p role="note" className="border-l-8 border-deadline bg-muted p-4">
            <strong>Data ini belum dicek ulang selama lebih dari 14 hari.</strong> Pastikan tenggat dan syaratnya di situs
            resmi penyelenggara.
          </p>
        )}

        <section aria-labelledby="fakta">
          <h2 id="fakta" className={`${sectionTitle} mb-3`}>
            Informasi lomba
          </h2>
          <Facts
            items={[
              [
                "Penyelenggara",
                lomba.organizerId ? (
                  <Link href={`/penyelenggara/${lomba.organizerId}`} className={link}>
                    {lomba.organizerName}
                  </Link>
                ) : (
                  (lomba.organizerName ?? UNKNOWN)
                ),
              ],
              ["Jenjang kuliah", formatList(lomba.educationLevels, LEVEL_LABELS)],
              ["Bidang", formatList(lomba.fields, FIELD_LABELS)],
              ["Biaya", formatFee(lomba)],
              ["Peserta", formatParticipation(lomba)],
              ["Format", lomba.format ? FORMAT_LABELS[lomba.format] : UNKNOWN],
              ["Lokasi", formatLocation(lomba)],
              ["Pendaftaran dibuka", formatDate(lomba.registrationOpensAt)],
              ["Tenggat pendaftaran", formatDeadline(closesAt, lomba.deadlineTimeKnown)],
              ["Pelaksanaan", formatDateRange(lomba.startsAt, lomba.endsAt)],
              [
                "Situs resmi",
                officialUrl ? (
                  <a href={officialUrl} rel="noopener noreferrer nofollow" className={`${link} break-all`}>
                    {new URL(officialUrl).host}
                  </a>
                ) : (
                  UNKNOWN
                ),
              ],
            ]}
          />
        </section>

        <section aria-labelledby="sumber">
          <h2 id="sumber" className={`${sectionTitle} mb-3`}>
            Asal data
          </h2>
          <Facts
            items={[
              [
                "Sumber",
                lomba.sources.length > 0 ? (
                  <ul>
                    {lomba.sources.map(({ name, url }) => (
                      <li key={url}>
                        {isHttpUrl(url) ? (
                          <a href={url} rel="noopener noreferrer nofollow" className={link}>
                            {name}
                          </a>
                        ) : (
                          name
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  UNKNOWN
                ),
              ],
              ["Terakhir dicek", formatDateTime(lomba.lastVerifiedAt)],
            ]}
          />
          <p className="mt-4">
            Data ini salah atau berubah?{" "}
            <Link href={`/koreksi?lomba=${slug}`} className={link}>
              Kirim koreksi untuk lomba ini
            </Link>
          </p>
        </section>
      </div>
    </article>
  );
}
