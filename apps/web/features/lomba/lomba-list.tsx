import { lombaStatus } from "@portal-lomba/domain";
import Link from "next/link";
import { calendarParts, daysLeftText, formatDeadline, formatFee, formatList } from "./format";
import { LEVEL_LABELS, STATUS_LABELS, UNKNOWN } from "./labels";
import type { Lomba } from "./queries";

/** Lembar kalender berisi tanggal tutup. Kuning berarti masih buka; teks di sebelahnya memuat hal yang sama. */
function CalendarSheet({ at, active }: { at: Date | null; active: boolean }) {
  const date = at && calendarParts(at);
  return (
    <div
      aria-hidden
      className={`flex h-20 w-16 shrink-0 flex-col items-center justify-center rounded-md sm:w-20 ${
        active ? "bg-deadline" : "bg-muted text-muted-foreground"
      }`}
    >
      <span className="text-3xl leading-none font-extrabold tabular-nums">{date ? date.day : "?"}</span>
      {date && <span className="mt-1 text-xs font-semibold">{`${date.month} ${date.year}`}</span>}
    </div>
  );
}

export function LombaList({ items, now, heading: Heading = "h2" }: { items: Lomba[]; now: Date; heading?: "h2" | "h3" }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {items.map((lomba) => {
        const status = lombaStatus(lomba, now);
        const closesAt = lomba.registrationClosesAt;
        return (
          <li key={lomba.id} className="relative flex gap-4 py-5 hover:bg-muted sm:gap-6 sm:px-3">
            <CalendarSheet at={closesAt} active={status === "open"} />
            <div className="min-w-0 flex-1">
              <Heading className="text-lg leading-snug font-bold break-words">
                {/* Seluruh baris dapat diklik, tetapi hanya judul yang menjadi tautan. */}
                <Link href={`/lomba/${lomba.slug}`} className="after:absolute after:inset-0 hover:underline">
                  {lomba.title}
                </Link>
              </Heading>
              <p className="text-muted-foreground">
                {lomba.organizerName ?? "Penyelenggara belum diketahui"}
              </p>
              <p className="mt-2">
                <strong className="font-semibold">
                  {status === "open" && closesAt ? daysLeftText(closesAt, now) : STATUS_LABELS[status]}
                </strong>
                {closesAt && (
                  <span className="block text-sm text-muted-foreground">
                    Tenggat {formatDeadline(closesAt, lomba.deadlineTimeKnown)}
                  </span>
                )}
              </p>
              <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                {[
                  ["Biaya", formatFee(lomba)],
                  ["Jenjang", formatList(lomba.educationLevels, LEVEL_LABELS)],
                ].map(([label, value]) => (
                  <div key={label} className="flex gap-1.5">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className={value === UNKNOWN ? "" : "font-semibold"}>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
