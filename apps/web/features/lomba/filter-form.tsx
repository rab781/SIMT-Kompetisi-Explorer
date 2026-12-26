"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { button } from "@/components/ui/styles";

/**
 * Formulir GET ke katalog. Tanpa JavaScript tetap terkirim; dengan JavaScript isian kosong
 * tidak ikut ke URL. Nomor halaman tidak dikirim, jadi hasil selalu kembali ke halaman 1.
 */
export function FilterForm({ search, children, activeCount }: { search: ReactNode; children: ReactNode; activeCount: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const form = useRef<HTMLFormElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [pending, startTransition] = useTransition();

  // Menyamakan isian dengan URL saat filter dihapus lewat tautan atau tombol kembali.
  useEffect(() => {
    for (const control of form.current?.elements ?? []) {
      if (control instanceof HTMLInputElement && control.type === "checkbox") {
        control.checked = params.getAll(control.name).flatMap((value) => value.split(",")).includes(control.value);
      } else if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) {
        control.value = params.get(control.name) ?? "";
      }
    }
  }, [params]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const filled = [...new FormData(event.currentTarget)].flatMap(([key, value]) =>
      typeof value === "string" && value.trim() ? [[key, value.trim()]] : []);
    const query = new URLSearchParams(filled).toString();
    setExpanded(false);
    startTransition(() => router.push(query ? `/lomba?${query}` : "/lomba"));
  }

  return (
    <form ref={form} action="/lomba" onSubmit={submit} role="search" aria-label="Cari dan saring lomba" className="space-y-4">
      {search}
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="filter-lomba"
        onClick={() => setExpanded(!expanded)}
        className={`${button.outline} w-full lg:hidden`}
      >
        {expanded ? "Tutup filter" : "Buka filter"}
        {activeCount > 0 && ` (${activeCount} dipakai)`}
      </button>
      <div id="filter-lomba" className={`${expanded ? "" : "hidden"} space-y-5 lg:block lg:[&_:is(input,select)]:scroll-mb-28`}>
        {children}
      </div>
      {/* Menempel di bawah layar lebar; scroll-mb menjaga isian yang difokus tidak tertutup. */}
      <div className="lg:sticky lg:bottom-0 lg:border-t lg:border-border lg:bg-background lg:py-4">
        <button type="submit" disabled={pending} className={`${button.primary} w-full`}>
          {pending ? "Mencari…" : "Tampilkan lomba"}
        </button>
      </div>
    </form>
  );
}
