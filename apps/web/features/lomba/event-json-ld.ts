import { PROVINCES } from "@portal-lomba/domain";
import type { LombaDetail } from "./queries";

const ATTENDANCE = { online: "Online", offline: "Offline", hybrid: "Mixed" } as const;

/** Data terstruktur schema.org. Nilai yang belum diketahui tidak ditulis. */
export function eventJsonLd(lomba: LombaDetail, pageUrl: string): string {
  const { format, provinceCode, officialUrl } = lomba;
  const place = provinceCode && {
    "@type": "Place",
    name: PROVINCES[provinceCode],
    address: { "@type": "PostalAddress", addressRegion: PROVINCES[provinceCode], addressCountry: "ID" },
  };
  const online = format && format !== "offline" && { "@type": "VirtualLocation", url: officialUrl ?? pageUrl };
  const locations = [place, online].filter(Boolean);
  const data = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: lomba.title,
    url: pageUrl,
    description: lomba.summary ?? undefined,
    startDate: lomba.startsAt?.toISOString(),
    endDate: lomba.endsAt?.toISOString(),
    eventAttendanceMode: format ? `https://schema.org/${ATTENDANCE[format]}EventAttendanceMode` : undefined,
    location: locations.length > 1 ? locations : locations[0],
    organizer: lomba.organizerName ? { "@type": "Organization", name: lomba.organizerName } : undefined,
    isAccessibleForFree: lomba.feeType ? lomba.feeType === "free" : undefined,
    sameAs: officialUrl ?? undefined,
  };
  // Mencegah judul yang memuat "</script>" menutup elemen script.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
