import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { page } from "@/components/ui/styles";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

const SITE_NAME = "Portal Lomba Mahasiswa";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: "Temukan lomba mahasiswa yang masih buka, lengkap dengan tenggat dan sumbernya.",
  openGraph: { siteName: SITE_NAME, locale: "id_ID", type: "website" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body className="flex min-h-screen flex-col bg-background font-sans text-foreground antialiased">
        <a
          href="#isi"
          className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-2 focus:rounded-md focus:bg-background focus:p-3"
        >
          Langsung ke isi
        </a>
        <header className="border-b border-border">
          <div className={`${page} flex flex-wrap items-center justify-between gap-x-4`}>
            <Link href="/" className="flex min-h-14 items-center font-extrabold sm:text-lg tracking-tight">
              {SITE_NAME}
            </Link>
            <nav aria-label="Utama">
              <Link href="/lomba" className="flex min-h-14 items-center font-semibold text-primary hover:underline">
                Semua lomba
              </Link>
            </nav>
          </div>
        </header>
        <main id="isi" tabIndex={-1} className="flex-1 py-8 outline-none sm:py-12">
          {children}
        </main>
        <footer className="border-t border-border py-6 text-sm text-muted-foreground">
          <div className={`${page} space-y-2`}>
            <nav aria-label="Bantuan dan informasi" className="flex flex-wrap gap-x-6">
              {[
                ["/kirim-lomba", "Kirim lomba"],
                ["/koreksi", "Kirim koreksi"],
                ["/koreksi?jenis=hapus", "Minta penghapusan"],
                ["/tentang-data", "Tentang data"],
                ["/privasi", "Kebijakan privasi"],
                ["/kontak", "Kontak"],
              ].map(([href, label]) => (
                <Link key={label} href={href!} className="flex min-h-11 items-center font-semibold text-primary hover:underline">
                  {label}
                </Link>
              ))}
            </nav>
            <p>Periksa kembali syarat dan tenggat di situs resmi penyelenggara sebelum mendaftar. Semua waktu dalam WIB.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
