import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { link, page, pageTitle, sectionTitle } from "@/components/ui/styles";
import { operator } from "@/lib/site";

export const metadata: Metadata = {
  title: "Kontak",
  description: "Cara menghubungi pengelola portal, dan penjelasan tentang PortalLombaBot untuk pemilik situs.",
  alternates: { canonical: "/kontak" },
};

export default async function ContactPage() {
  await connection();
  const { name, email } = operator();
  return (
    <div className={page}>
      <div className="max-w-2xl space-y-8">
        <header>
          <h1 className={pageTitle}>Kontak</h1>
          <p className="mt-3 text-lg text-muted-foreground">
            Portal ini dikelola oleh {name}. Kirim email ke{" "}
            <a href={`mailto:${email}`} className={`${link} break-all`}>{email}</a>.
          </p>
        </header>

        <section aria-labelledby="lomba" className="space-y-3">
          <h2 id="lomba" className={sectionTitle}>Urusan data lomba</h2>
          <p>Pakai formulir berikut agar kiriman Anda mendapat nomor dan langsung masuk antrean admin.</p>
          <ul className="list-disc space-y-2 pl-5">
            <li><Link href="/kirim-lomba" className={link}>Kirim lomba</Link> untuk menambahkan lomba baru.</li>
            <li><Link href="/koreksi" className={link}>Kirim koreksi</Link> bila ada data yang salah.</li>
            <li><Link href="/koreksi?jenis=hapus" className={link}>Minta penghapusan</Link> bila lomba Anda tidak ingin ditampilkan.</li>
          </ul>
          <p>
            Pertanyaan tentang pendaftaran, hadiah, atau hasil lomba dijawab oleh penyelenggaranya. Tautan situs resmi ada di
            halaman setiap lomba.
          </p>
        </section>

        <section aria-labelledby="bot" className="space-y-3">
          <h2 id="bot" className={sectionTitle}>Untuk pemilik situs: PortalLombaBot</h2>
          <p>
            Program kami memperkenalkan diri sebagai <strong>PortalLombaBot</strong>. Tugasnya membaca data dasar lomba, seperti
            nama, penyelenggara, dan tenggat, dengan tautan ke halaman aslinya.
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>Mematuhi <code>robots.txt</code> dan <code>Retry-After</code>.</li>
            <li>Meminta satu halaman setiap kali, dengan jeda minimal 2 detik.</li>
            <li>Berhenti bila situs menolak akses atau meminta CAPTCHA.</li>
          </ul>
          <p>
            Untuk menghentikannya, tulis email ke alamat di atas dengan nama domain Anda, atau tambahkan baris ini ke{" "}
            <code>robots.txt</code>:
          </p>
          <pre className="rounded-lg bg-muted p-4"><code>{"User-agent: PortalLombaBot\nDisallow: /"}</code></pre>
        </section>

        <p>
          Cara kami memperlakukan data pribadi dijelaskan di <Link href="/privasi" className={link}>Kebijakan privasi</Link>.
        </p>
      </div>
    </div>
  );
}
