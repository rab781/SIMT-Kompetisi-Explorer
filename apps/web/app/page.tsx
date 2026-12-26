import { FIELDS, parseLombaFilter } from "@portal-lomba/domain";
import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { button, link, page, pageTitle, sectionTitle } from "@/components/ui/styles";
import { SearchInput } from "@/features/lomba/filter-fields";
import { FIELD_LABELS } from "@/features/lomba/labels";
import { LombaList } from "@/features/lomba/lomba-list";
import { searchLomba } from "@/features/lomba/queries";

const NEAREST = 6;

export default async function HomePage() {
  const { items, total, now } = await searchLomba(parseLombaFilter({}), NEAREST);

  return (
    <div className={`${page} space-y-12`}>
      <section className="max-w-3xl">
        <h1 className={pageTitle}>Lomba mahasiswa yang masih buka</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Diurutkan dari tenggat terdekat. Setiap lomba memuat sumber dan waktu pengecekan terakhirnya.
        </p>
        <form action="/lomba" role="search" className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
          <SearchInput />
          <button type="submit" className={button.primary}>
            Cari lomba
          </button>
        </form>
      </section>

      <section aria-labelledby="terdekat">
        <h2 id="terdekat" className={`${sectionTitle} mb-4`}>
          Tutup paling dekat
        </h2>
        {items.length > 0 ? (
          <>
            <LombaList items={items} now={now} heading="h3" />
            <Link href="/lomba" className={`${link} mt-5 inline-block`}>
              Lihat semua {total} lomba yang masih buka
            </Link>
          </>
        ) : (
          <Notice as="h2" title="Belum ada lomba yang masih buka">
            <p>Lomba akan tampil di sini setelah datanya diperiksa.</p>
          </Notice>
        )}
      </section>

      <section aria-labelledby="bidang">
        <h2 id="bidang" className={sectionTitle}>
          Cari menurut bidang
        </h2>
        <ul className="mt-3 grid grid-cols-2 gap-x-6 sm:grid-cols-4">
          {FIELDS.map((name) => (
            <li key={name}>
              <Link href={`/lomba?bidang=${name}`} className="flex min-h-11 items-center font-semibold text-primary hover:underline">
                {FIELD_LABELS[name]}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
