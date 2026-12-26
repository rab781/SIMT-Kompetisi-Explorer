import type { LombaFilter } from "@portal-lomba/domain";
import Link from "next/link";
import { button } from "@/components/ui/styles";
import { catalogUrl } from "./active-filters";

export function Pagination({ filter, pageCount }: { filter: LombaFilter; pageCount: number }) {
  if (pageCount <= 1) return null;
  const { page } = filter;
  return (
    <nav aria-label="Halaman hasil" className="mt-6 flex flex-wrap items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={catalogUrl({ ...filter, page: page - 1 })} className={button.outline}>
          Sebelumnya
        </Link>
      ) : (
        <span />
      )}
      <span>{`Halaman ${page} dari ${pageCount}`}</span>
      {page < pageCount ? (
        <Link href={catalogUrl({ ...filter, page: page + 1 })} className={button.outline}>
          Berikutnya
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
