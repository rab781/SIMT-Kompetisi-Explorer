type Values = Record<string, unknown> | null;
const HIDDEN = new Set(["updated_at", "created_at"]);

const show = (value: unknown): string => {
  if (value === null || value === undefined || value === "") return "kosong";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 160 ? `${text.slice(0, 160)}…` : text;
};

/** Kolom yang berbeda antara dua keadaan. Kolom kosong pada data baru tidak ditampilkan. */
export function changedFields(before: Values, after: Values): { field: string; from: string; to: string }[] {
  const keys = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])];
  return keys
    .filter((key) => !HIDDEN.has(key))
    .map((field) => ({ field, from: show(before?.[field]), to: show(after?.[field]) }))
    .filter(({ from, to }) => from !== to);
}
