const TRACKING_PARAMS = /^(utm_.+|fbclid|gclid|igsh|igshid)$/i;
const PROFILE_HOSTS = new Set(["instagram.com", "tiktok.com", "facebook.com", "x.com", "twitter.com"]);

function parseHttpUrl(raw: string): URL | null {
  const url = URL.parse(raw.trim());
  if (!url || !["http:", "https:"].includes(url.protocol)) return null;
  // Kredensial di URL dapat menyamarkan alamat tujuan.
  if (url.username || url.password) return null;
  return url;
}

export const isHttpUrl = (raw: string): boolean => parseHttpUrl(raw) !== null;

/** Kunci pembanding URL. Bukan untuk ditampilkan atau dibuka. */
export function normalizeUrl(raw: string): string | null {
  const url = parseHttpUrl(raw);
  if (!url) return null;
  const host = url.host.replace(/^www\./, "").replace(/\.$/, "");
  const params = [...url.searchParams].filter(([key]) => !TRACKING_PARAMS.test(key));
  const query = new URLSearchParams(params);
  query.sort();
  const path = url.pathname.replace(/\/+$/, "");
  // "#/lomba-a" adalah route pada aplikasi satu halaman; "#daftar" hanya posisi di halaman.
  const route = /^#!?\//.test(url.hash) ? url.hash : "";
  return `${host}${path}${query.size ? `?${query}` : ""}${route}`;
}

/** Beranda dan profil media sosial dipakai banyak lomba, jadi bukan bukti lomba yang sama. */
export function isSharedUrl(normalized: string): boolean {
  if (!normalized.includes("/") && !normalized.includes("?") && !normalized.includes("#")) return true;
  const [host, ...segments] = normalized.split("/");
  return host === "linktr.ee" || (PROFILE_HOSTS.has(host!) && segments.length === 1 && !normalized.includes("?"));
}
