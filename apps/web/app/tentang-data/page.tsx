import { isHttpUrl } from "@portal-lomba/domain";
import type { Metadata } from "next";
import Link from "next/link";
import { Facts } from "@/components/ui/facts";
import { link, page, pageTitle, sectionTitle } from "@/components/ui/styles";
import { formatDate } from "@/features/lomba/format";
import { listAutomaticSources } from "@/features/lomba/queries";

export const metadata: Metadata = {
  title: "Tentang data",
  description: "Dari mana data lomba di portal ini berasal, cara kami memeriksanya, dan cara memperbaiki atau menghapusnya.",
  alternates: { canonical: "/tentang-data" },
};

export default async function AboutDataPage() {
  const sources = await listAutomaticSources();
  return (
    <div className={page}>
      <div className="max-w-2xl space-y-8">
        <header>
          <h1 className={pageTitle}>Tentang data</h1>
          <p className="mt-3 text-lg text-muted-foreground">
            Dari mana data lomba berasal, cara kami memeriksanya, dan cara memperbaikinya.
          </p>
        </header>

        <section aria-labelledby="asal" className="space-y-3">
          <h2 id="asal" className={sectionTitle}>Asal data</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li><strong>Situs resmi penyelenggara.</strong> Admin membaca laman atau panduan resminya, lalu mengisi datanya.</li>
            <li><strong>Kiriman penyelenggara.</strong> Dikirim lewat formulir <Link href="/kirim-lomba" className={link}>Kirim lomba</Link>.</li>
            <li>
              <strong>Sumber otomatis.</strong>{" "}
              {sources.length === 0
                ? "Saat ini belum ada. Kami hanya akan mengambil data otomatis dari situs yang aturannya sudah kami tinjau."
                : "Data dari situs berikut diambil otomatis, setelah aturan situsnya kami tinjau."}
            </li>
          </ul>
          {sources.length > 0 && (
            <Facts
              items={sources.map(({ name, url, checkedAt }) => [
                name,
                <span key={name}>
                  {isHttpUrl(url) && <><a href={url} rel="noopener noreferrer nofollow" className={link}>{new URL(url).host}</a>, </>}
                  ketentuan ditinjau {formatDate(checkedAt)}
                </span>,
              ])}
            />
          )}
          <p>Setiap halaman lomba mencantumkan sumbernya dan kapan datanya terakhir dicek.</p>
        </section>

        <section aria-labelledby="periksa" className="space-y-3">
          <h2 id="periksa" className={sectionTitle}>Cara kami memeriksa</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Lomba baru hanya terbit setelah disetujui admin.</li>
            <li>Lomba harus menerima mahasiswa. Lomba khusus siswa sekolah tidak dimasukkan.</li>
            <li>Data yang tidak ditemukan ditulis &ldquo;Belum diketahui&rdquo;. Kami tidak menebaknya.</li>
            <li>Bila sumber hanya menyebut tanggal tenggat, lomba dianggap buka sampai akhir hari itu dalam WIB.</li>
            <li>Lomba yang tidak dicek ulang selama lebih dari 14 hari diberi peringatan.</li>
          </ul>
          <p>
            Data tetap bisa keliru atau terlambat berubah. Yang berlaku selalu pengumuman resmi penyelenggara, dan
            pendaftaran dilakukan di situs mereka, bukan di portal ini.
          </p>
        </section>

        <section aria-labelledby="ubah" className="space-y-3">
          <h2 id="ubah" className={sectionTitle}>Memperbaiki atau menghapus data</h2>
          <p>
            Ada data yang salah? <Link href="/koreksi" className={link}>Kirim koreksi</Link>. Penyelenggara yang tidak ingin
            lombanya ditampilkan dapat <Link href="/koreksi?jenis=hapus" className={link}>meminta penghapusan</Link>.
            Keduanya diperiksa admin sebelum portal berubah.
          </p>
          <p>
            Pemilik situs sumber dapat meminta kami berhenti mengambil data lewat halaman{" "}
            <Link href="/kontak" className={link}>Kontak</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
