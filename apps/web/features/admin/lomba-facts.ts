import { formatDate, formatDateRange, formatDeadline, formatFee, formatList, formatLocation, formatParticipation } from "@/features/lomba/format";
import { FIELD_LABELS, FORMAT_LABELS, LEVEL_LABELS, UNKNOWN } from "@/features/lomba/labels";
import { PUBLICATION_LABELS } from "./labels";
import type { AdminLomba } from "./queries";

/** Fakta lomba sebagai teks, untuk membandingkan dua lomba baris demi baris. */
export const factRows = (lomba: AdminLomba): [label: string, value: string][] => [
  ["Judul", lomba.title],
  ["Status terbit", PUBLICATION_LABELS[lomba.publicationStatus]],
  ["Penyelenggara", lomba.organizerName ?? UNKNOWN],
  ["Situs resmi", lomba.officialUrl ?? UNKNOWN],
  ["Pendaftaran dibuka", formatDate(lomba.registrationOpensAt)],
  ["Tenggat", formatDeadline(lomba.registrationClosesAt, lomba.deadlineTimeKnown)],
  ["Pelaksanaan", formatDateRange(lomba.startsAt, lomba.endsAt)],
  ["Jenjang", formatList(lomba.educationLevels, LEVEL_LABELS)],
  ["Bidang", formatList(lomba.fields, FIELD_LABELS)],
  ["Biaya", formatFee(lomba)],
  ["Peserta", formatParticipation(lomba)],
  ["Format", lomba.format ? FORMAT_LABELS[lomba.format] : UNKNOWN],
  ["Lokasi", formatLocation(lomba)],
];
