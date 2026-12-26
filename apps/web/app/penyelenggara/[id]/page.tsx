import { isHttpUrl } from "@portal-lomba/domain";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Facts } from "@/components/ui/facts";
import { link, page, pageTitle, sectionTitle } from "@/components/ui/styles";
import { UNKNOWN } from "@/features/lomba/labels";
import { LombaList } from "@/features/lomba/lomba-list";
import { getOrganizer } from "@/features/lomba/queries";

export async function generateMetadata({ params }: PageProps<"/penyelenggara/[id]">): Promise<Metadata> {
  const { id } = await params;
  const found = await getOrganizer(id);
  if (!found) notFound();
  const { name } = found.organizer;
  return {
    title: name,
    description: `Lomba mahasiswa dari ${name} yang tercatat di portal ini.`,
    alternates: { canonical: `/penyelenggara/${id}` },
  };
}

export default async function OrganizerPage({ params }: PageProps<"/penyelenggara/[id]">) {
  const { id } = await params;
  const found = await getOrganizer(id);
  if (!found) notFound();
  const { organizer, items, now } = found;
  const website = organizer.website && isHttpUrl(organizer.website) ? organizer.website : null;

  return (
    <div className={`${page} space-y-8`}>
      <h1 className={`${pageTitle} break-words`}>{organizer.name}</h1>
      <Facts
        items={[
          [
            "Situs",
            website ? (
              <a href={website} rel="noopener noreferrer nofollow" className={`${link} break-all`}>
                {new URL(website).host}
              </a>
            ) : (
              UNKNOWN
            ),
          ],
          ["Lomba di portal ini", String(items.length)],
        ]}
      />
      <section aria-labelledby="riwayat">
        <h2 id="riwayat" className={`${sectionTitle} mb-3`}>
          Semua lomba, tenggat terbaru lebih dulu
        </h2>
        <LombaList items={items} now={now} heading="h3" />
      </section>
    </div>
  );
}
