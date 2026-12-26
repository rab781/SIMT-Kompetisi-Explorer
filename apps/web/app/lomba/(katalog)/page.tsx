import { parseLombaFilter } from "@portal-lomba/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { button, link, page, pageTitle } from "@/components/ui/styles";
import { activeFilters, catalogUrl } from "@/features/lomba/active-filters";
import { FilterFields, SearchInput } from "@/features/lomba/filter-fields";
import { FilterForm } from "@/features/lomba/filter-form";
import { LombaList } from "@/features/lomba/lomba-list";
import { Pagination } from "@/features/lomba/pagination";
import { PAGE_SIZE, searchLomba } from "@/features/lomba/queries";

export async function generateMetadata({ searchParams }: PageProps<"/lomba">): Promise<Metadata> {
  const filter = parseLombaFilter(await searchParams);
  return {
    title: "Semua lomba yang masih buka",
    description: "Saring lomba mahasiswa menurut jenjang, bidang, biaya, format, dan provinsi.",
    alternates: { canonical: catalogUrl(filter) },
  };
}

export default async function CatalogPage({ searchParams }: PageProps<"/lomba">) {
  const filter = parseLombaFilter(await searchParams);
  const { items, total, now } = await searchLomba(filter);
  const active = activeFilters(filter);

  return (
    <div className={page}>
      <h1 className={pageTitle}>Lomba yang masih buka</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-[17rem_1fr] lg:gap-12">
        <FilterForm search={<SearchInput defaultValue={filter.query} />} activeCount={active.length - (filter.query ? 1 : 0)}>
          <FilterFields filter={filter} />
        </FilterForm>

        <section aria-label="Hasil pencarian" className="min-w-0">
          <p role="status" className="font-semibold">
            {total === null ? "Halaman ini melewati hasil terakhir" : `${total} lomba${total > 1 ? ", tenggat terdekat lebih dulu" : ""}`}
          </p>
          {active.length > 0 && (
            <ul aria-label="Filter yang dipakai" className="mt-3 flex flex-wrap items-center gap-2">
              {active.map(({ label, removeUrl }) => (
                <li key={label}>
                  <Link
                    href={removeUrl}
                    aria-label={`Hapus filter ${label}`}
                    className="flex min-h-9 items-center gap-2 rounded-full bg-muted px-3 text-sm font-semibold break-all hover:bg-border"
                  >
                    {label}
                    <span aria-hidden>×</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/lomba" className={`${link} inline-flex min-h-9 items-center px-1 text-sm`}>
                  Hapus semua filter
                </Link>
              </li>
            </ul>
          )}
          <div className="mt-4">
            {items.length > 0 && <LombaList items={items} now={now} />}
            {total === 0 && active.length > 0 && (
              <Notice title="Tidak ada lomba yang cocok">
                <p>Hapus salah satu filter di atas, atau tampilkan semua lomba.</p>
                <Link href="/lomba" className={button.primary}>
                  Tampilkan semua lomba
                </Link>
              </Notice>
            )}
            {total === 0 && active.length === 0 && (
              <Notice title="Belum ada lomba yang masih buka">
                <p>Lomba akan tampil di sini setelah datanya diperiksa.</p>
              </Notice>
            )}
            {total === null && (
              <Notice title="Tidak ada lomba di halaman ini">
                <Link href={catalogUrl({ ...filter, page: 1 })} className={button.primary}>
                  Ke halaman pertama
                </Link>
              </Notice>
            )}
          </div>
          {total !== null && <Pagination filter={filter} pageCount={Math.ceil(total / PAGE_SIZE)} />}
        </section>
      </div>
    </div>
  );
}
