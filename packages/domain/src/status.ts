export const LOMBA_STATUSES = ["upcoming", "open", "closed", "unknown"] as const;
export type LombaStatus = (typeof LOMBA_STATUSES)[number];

/**
 * Status pendaftaran pada waktu `now`. Tidak pernah disimpan.
 * Ekspresi SQL di packages/db harus mengikuti urutan aturan yang sama.
 */
export function lombaStatus(
  dates: { registrationOpensAt: Date | null; registrationClosesAt: Date | null },
  now: Date,
): LombaStatus {
  if (!dates.registrationClosesAt) return "unknown";
  if (now > dates.registrationClosesAt) return "closed";
  if (dates.registrationOpensAt && now < dates.registrationOpensAt) return "upcoming";
  return "open";
}

const STALE_AFTER_MS = 14 * 86_400_000;

/** Data yang lebih dari 14 hari tidak dicek ulang perlu diberi peringatan. */
export const isStale = (lastVerifiedAt: Date, now: Date): boolean =>
  now.getTime() - lastVerifiedAt.getTime() > STALE_AFTER_MS;
