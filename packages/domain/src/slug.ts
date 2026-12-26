const MAX_LENGTH = 80;

/** Slug dari judul. Tahun edisi ditambahkan bila judul belum memuatnya. */
export function lombaSlug(title: string, editionYear: number | null): string {
  const words = title
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " dan ")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const year = editionYear === null ? null : String(editionYear);
  const suffix = year && !words.includes(year) ? `-${year}` : "";

  let base = words.join("-") || "lomba";
  const room = MAX_LENGTH - suffix.length;
  if (base.length > room) {
    const cut = base.slice(0, room + 1).lastIndexOf("-");
    base = base.slice(0, cut > 0 ? cut : room);
  }
  return base + suffix;
}

/** Menambahkan -2, -3, dan seterusnya. Constraint unik di database tetap menjadi penentu akhir. */
export function uniqueSlug(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}
