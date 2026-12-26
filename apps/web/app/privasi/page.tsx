import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Facts } from "@/components/ui/facts";
import { link, page, pageTitle, sectionTitle } from "@/components/ui/styles";
import { operator } from "@/lib/site";

export const metadata: Metadata = {
  title: "Kebijakan privasi",
  description: "Data pribadi yang disimpan portal ini, tujuannya, lama penyimpanannya, dan hak Anda.",
  alternates: { canonical: "/privasi" },
};

// Isi halaman ini harus sama dengan yang dilakukan kode. Ubah bersama features/kiriman dan private.purge_contact_data().
export default async function PrivacyPage() {
  await connection();
  const { name, email } = operator();
  return (
    <div className={page}>
      <div className="max-w-2xl space-y-8">
        <header>
          <h1 className={pageTitle}>Kebijakan privasi</h1>
          <p className="mt-3 text-lg text-muted-foreground">
            Anda dapat mencari dan membaca lomba tanpa akun dan tanpa memberi data pribadi kepada kami. Data pribadi baru kami simpan saat
            Anda mengirim formulir.
          </p>
          <p className="mt-2 text-muted-foreground">Terakhir diperbarui 26 Desember 2026</p>
        </header>

        <section aria-labelledby="pengelola" className="space-y-3">
          <h2 id="pengelola" className={sectionTitle}>Pengelola data</h2>
          <p>
            Portal ini dikelola oleh {name}. Hubungi{" "}
            <a href={`mailto:${email}`} className={`${link} break-all`}>{email}</a> untuk semua urusan data pribadi.
          </p>
        </section>

        <section aria-labelledby="data" className="space-y-3">
          <h2 id="data" className={sectionTitle}>Data yang disimpan saat Anda mengirim formulir</h2>
          <Facts
            items={[
              ["Alamat email", "Dipakai admin untuk bertanya tentang kiriman Anda. Dihapus otomatis 90 hari setelah kiriman selesai diproses."],
              ["Pesan", "Penjelasan yang Anda tulis di formulir koreksi atau penghapusan. Dipakai untuk memeriksa permintaan, lalu dihapus otomatis bersama alamat email."],
              [
                "Data lomba dan tautan bukti",
                "Dipakai untuk memeriksa kiriman, lalu disimpan sebagai catatan keputusan sampai Anda meminta penghapusannya. Mohon jangan menulis data pribadi di sini.",
              ],
              ["Kode dari alamat IP", "Alamat IP diubah menjadi kode (hash) untuk membatasi kiriman spam. Alamat aslinya tidak masuk database kami. Kode dihapus paling lama dua hari kemudian."],
            ]}
          />
          <p>
            Email dan isi kiriman kami proses atas persetujuan Anda. Kode alamat IP kami proses karena kami berkepentingan
            melindungi portal dari spam.
          </p>
          <p>
            Data lomba yang disetujui, termasuk nama penyelenggara dan situs resminya, tampil untuk umum. Email dan pesan
            Anda hanya dapat dilihat admin.
          </p>
        </section>

        <section aria-labelledby="pihak-lain" className="space-y-3">
          <h2 id="pihak-lain" className={sectionTitle}>Pihak lain yang terlibat</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Cloudflare Turnstile</strong> memeriksa bahwa pengirim formulir bukan bot. Saat halaman formulir dibuka,
              Cloudflare menerima alamat IP dan informasi browser Anda. Lihat{" "}
              <a href="https://www.cloudflare.com/turnstile-privacy-policy/" rel="noopener noreferrer" className={link}>
                penjelasan privasi Turnstile
              </a>.
            </li>
            <li>
              <strong>Cloudflare</strong> juga meneruskan semua kunjungan ke server kami. Cloudflare menerima alamat IP,
              informasi browser, dan halaman yang Anda buka untuk mengirim halaman dan menahan serangan. Lihat{" "}
              <a href="https://www.cloudflare.com/privacypolicy/" rel="noopener noreferrer" className={link}>
                kebijakan privasi Cloudflare
              </a>.
            </li>
            <li>
              <strong>Supabase</strong> menyimpan database portal, termasuk data dari formulir, di pusat data Singapura. Lihat{" "}
              <a href="https://supabase.com/privacy" rel="noopener noreferrer" className={link}>
                kebijakan privasi Supabase
              </a>.
            </li>
          </ul>
          <p>Kami tidak menjual data Anda dan tidak memasang iklan atau alat analisis pengunjung.</p>
        </section>

        <section aria-labelledby="cookie" className="space-y-3">
          <h2 id="cookie" className={sectionTitle}>Cookie</h2>
          <p>Portal ini tidak memasang cookie untuk pengunjung. Cookie masuk hanya dipakai di halaman admin.</p>
        </section>

        <section aria-labelledby="hak" className="space-y-3">
          <h2 id="hak" className={sectionTitle}>Hak Anda</h2>
          <p>Menurut Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi, Anda antara lain berhak:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>melihat dan mendapat salinan data Anda;</li>
            <li>memperbaiki data yang salah;</li>
            <li>menarik persetujuan dan meminta data Anda dihapus.</li>
          </ul>
          <p>
            Kirim permintaan ke <a href={`mailto:${email}`} className={`${link} break-all`}>{email}</a> dari alamat email yang Anda pakai
            di formulir, dan sertakan nomor kiriman. Permintaan melihat data, memperbaiki data, atau menarik persetujuan kami
            penuhi paling lambat 3 x 24 jam setelah diterima.
          </p>
          <p>
            Ingin menghapus lomba, bukan data pribadi? Pakai <Link href="/koreksi?jenis=hapus" className={link}>formulir penghapusan</Link>.
          </p>
        </section>

        <section aria-labelledby="perubahan" className="space-y-3">
          <h2 id="perubahan" className={sectionTitle}>Perubahan kebijakan</h2>
          <p>
            Perubahan ditulis di halaman ini sebelum berlaku. Bila perubahan memengaruhi data yang masih kami simpan, kami
            memberi tahu Anda lewat email selama alamatnya belum dihapus.
          </p>
        </section>
      </div>
    </div>
  );
}
