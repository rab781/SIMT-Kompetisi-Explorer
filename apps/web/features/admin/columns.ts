import { deriveEditionYear, normalizeUrl, type LombaEdit } from "@portal-lomba/domain";
import { toInputDate } from "@/features/lomba/format";
import type { Lomba } from "@/features/lomba/queries";

type ParsedDate = NonNullable<LombaEdit["startsAt"]>;

/**
 * Formulir hanya memuat tanggal. Bila tanggalnya tidak diubah, waktu asli dari sumber dipertahankan
 * agar nilai yang tidak disunting tidak ikut terkunci.
 */
const keepTime = (value: ParsedDate | null, previous: Date | null | undefined): Date | null =>
  value && previous && !value.timeKnown && toInputDate(value.at) === toInputDate(previous) ? previous : (value?.at ?? null);

/** Mengubah isian admin menjadi kolom tabel lomba. */
export function toColumns(edit: LombaEdit, organizerId: string | null, previous?: Lomba | null) {
  const closesAt = keepTime(edit.registrationClosesAt, previous?.deadlineTimeKnown ? null : previous?.registrationClosesAt);
  return {
    title: edit.title,
    edition_year: deriveEditionYear(edit.title, closesAt),
    organizer_id: organizerId,
    organizer_name: edit.organizerName,
    official_url: edit.officialUrl,
    official_url_key: edit.officialUrl && normalizeUrl(edit.officialUrl),
    summary: edit.summary,
    registration_opens_at: keepTime(edit.registrationOpensAt, previous?.registrationOpensAt),
    registration_closes_at: closesAt,
    deadline_time_known: edit.registrationClosesAt?.timeKnown ?? false,
    starts_at: keepTime(edit.startsAt, previous?.startsAt),
    ends_at: keepTime(edit.endsAt, previous?.endsAt),
    open_to_students: edit.openToStudents,
    education_levels: edit.educationLevels,
    fields: edit.fields,
    fee_type: edit.feeType,
    fee_min: edit.feeMin,
    fee_max: edit.feeMax,
    format: edit.format,
    province_code: edit.provinceCode,
    participation: edit.participation,
    team_min: edit.teamMin,
    team_max: edit.teamMax,
    publication_status: edit.publicationStatus,
  };
}
