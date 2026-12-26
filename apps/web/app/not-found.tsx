import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { button, page } from "@/components/ui/styles";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return (
    <div className={page}>
      <Notice as="h1" title="Halaman tidak ditemukan">
        <p>Alamatnya mungkin salah, atau lombanya sudah tidak ditampilkan.</p>
        <Link href="/lomba" className={button.primary}>
          Lihat semua lomba
        </Link>
      </Notice>
    </div>
  );
}
