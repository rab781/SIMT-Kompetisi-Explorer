/** Menerima alamat halaman lomba di portal ini maupun slug-nya saja. */
export function slugFromInput(value: string): string {
  const path = URL.parse(value)?.pathname ?? value;
  return path.match(/^\/?lomba\/([^/?#]+)/)?.[1] ?? value;
}
