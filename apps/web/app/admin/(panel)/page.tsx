import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { pageTitle } from "@/components/ui/styles";
import { reviewLabel, reviewTitle } from "@/features/admin/labels";
import { ResultMessage } from "@/features/admin/message";
import { Pager, readPage } from "@/features/admin/pager";
import { openReviews } from "@/features/admin/queries";
import { formatDateTime } from "@/features/lomba/format";

export default async function ReviewQueuePage({ searchParams }: PageProps<"/admin">) {
  const params = await searchParams;
  const page = readPage(params.page);
  const { items, hasNext } = await openReviews(page);
  return (
    <>
      <ResultMessage code={params.pesan} />
      <h1 className={`${pageTitle} mb-6`}>Tinjauan</h1>
      {items.length === 0 ? (
        <Notice title="Tidak ada yang perlu ditinjau">
          <p>Kiriman, koreksi, dan permintaan penghapusan akan tampil di sini, yang terlama lebih dulu.</p>
        </Notice>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {items.map((item) => (
            <li key={item.id} className="relative py-4 hover:bg-muted sm:px-3">
              <h2 className="text-lg font-bold break-words">
                <Link href={`/admin/tinjauan/${item.id}`} className="after:absolute after:inset-0 hover:underline">
                  {reviewTitle(item)}
                </Link>
              </h2>
              <p>{reviewLabel(item)}</p>
              <p className="text-sm text-muted-foreground">Masuk {formatDateTime(new Date(item.created_at))}</p>
            </li>
          ))}
        </ul>
      )}
      <Pager path="/admin" page={page} hasNext={hasNext} />
    </>
  );
}
