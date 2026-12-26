import Link from "next/link";
import { button } from "@/components/ui/styles";

export const readPage = (value: string | string[] | undefined): number =>
  typeof value === "string" && /^[1-9]\d{0,3}$/.test(value) ? Number(value) : 1;

export function Pager({ path, params = {}, page, hasNext }: { path: string; params?: Record<string, string>; page: number; hasNext: boolean }) {
  if (page === 1 && !hasNext) return null;
  const url = (target: number) => `${path}?${new URLSearchParams({ ...params, page: String(target) })}`;
  return (
    <nav aria-label="Halaman" className="mt-6 flex items-center gap-3">
      {page > 1 && <Link href={url(page - 1)} className={button.outline}>Sebelumnya</Link>}
      <span>Halaman {page}</span>
      {hasNext && <Link href={url(page + 1)} className={button.outline}>Berikutnya</Link>}
    </nav>
  );
}
