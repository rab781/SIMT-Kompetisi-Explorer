import { PORTAL_TIME_ZONE } from "./time";
import { isSharedUrl, normalizeUrl } from "./url";

/** Titik awal dari design.md; setel ulang dengan contoh berlabel setelah ada data nyata. */
export const TITLE_SIMILARITY_THRESHOLD = 0.65;
const MAX_DEADLINE_GAP_MS = 7 * 24 * 60 * 60 * 1000;

export type MatchInput = {
  title: string;
  officialUrl: string | null;
  editionYear: number | null;
  registrationClosesAt: Date | null;
};
export type MatchCandidate = MatchInput & { id: string };
export type MatchDecision =
  | { action: "merge"; lombaId: string }
  | { action: "review"; lombaIds: string[] }
  | { action: "create" };

function trigrams(text: string): Set<string> {
  const result = new Set<string>();
  for (const word of text.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    if (!word) continue;
    const padded = `  ${word} `;
    for (let i = 0; i + 3 <= padded.length; i++) result.add(padded.slice(i, i + 3));
  }
  return result;
}

/** Kemiripan 0 sampai 1 dengan cara hitung yang sama seperti `similarity()` di pg_trgm. */
export function titleSimilarity(a: string, b: string): number {
  const left = trigrams(a);
  const right = trigrams(b);
  const shared = [...left].filter((item) => right.has(item)).length;
  const total = left.size + right.size - shared;
  return total === 0 ? 0 : shared / total;
}

/** Tahun di judul didahulukan; bila tidak ada, dipakai tahun tenggat dalam WIB. */
export function deriveEditionYear(title: string, registrationClosesAt: Date | null): number | null {
  const years = new Set(title.match(/\b20\d{2}\b/g));
  if (years.size === 1) return Number([...years][0]);
  if (years.size > 1 || !registrationClosesAt) return null;
  return Number(new Intl.DateTimeFormat("en", { timeZone: PORTAL_TIME_ZONE, year: "numeric" }).format(registrationClosesAt));
}

function compare(a: MatchInput, b: MatchInput): "same" | "unsure" | "different" {
  const editionKnown = a.editionYear !== null && b.editionYear !== null;
  if (editionKnown && a.editionYear !== b.editionYear) return "different";

  const url = a.officialUrl && normalizeUrl(a.officialUrl);
  if (url && !isSharedUrl(url) && b.officialUrl && url === normalizeUrl(b.officialUrl)) {
    return editionKnown ? "same" : "unsure";
  }
  if (titleSimilarity(a.title, b.title) < TITLE_SIMILARITY_THRESHOLD) return "different";
  if (!a.registrationClosesAt || !b.registrationClosesAt) return "unsure";
  const gap = Math.abs(a.registrationClosesAt.getTime() - b.registrationClosesAt.getTime());
  return gap <= MAX_DEADLINE_GAP_MS ? "unsure" : "different";
}

/**
 * Menentukan nasib data baru yang (sumber, ID eksternal)-nya belum dikenal.
 * Hanya bukti pasti yang digabung otomatis; sisanya diputuskan admin.
 */
export function decideMatch(draft: MatchInput, candidates: readonly MatchCandidate[]): MatchDecision {
  const same: string[] = [];
  const unsure: string[] = [];
  for (const candidate of candidates) {
    const result = compare(draft, candidate);
    if (result === "same") same.push(candidate.id);
    else if (result === "unsure") unsure.push(candidate.id);
  }
  if (same.length === 1) return { action: "merge", lombaId: same[0]! };
  const lombaIds = [...same, ...unsure];
  return lombaIds.length ? { action: "review", lombaIds } : { action: "create" };
}
