import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/ui/action-form";
import { TextArea, TextField } from "@/components/ui/form-controls";
import { link, page, pageTitle } from "@/components/ui/styles";
import { submitForm } from "@/features/kiriman/actions";
import { ContactFields } from "@/features/kiriman/contact-fields";

const TEXT = {
  correction: {
    title: "Kirim koreksi",
    intro: "Beri tahu kami data lomba yang salah atau sudah berubah.",
    message: "Data mana yang salah, dan apa yang benar?",
    submit: "Kirim koreksi",
    other: "Ingin lomba dihapus dari portal? Minta penghapusan",
  },
  removal: {
    title: "Minta penghapusan",
    intro: "Untuk penyelenggara yang ingin lombanya tidak lagi ditampilkan di portal ini.",
    message: "Mengapa lomba ini perlu dihapus, dan apa peran Anda?",
    submit: "Kirim permintaan",
    other: "Hanya ingin memperbaiki data? Kirim koreksi",
  },
};

async function readParams(searchParams: PageProps<"/koreksi">["searchParams"]) {
  const { jenis, lomba } = await searchParams;
  return { kind: jenis === "hapus" ? ("removal" as const) : ("correction" as const), slug: typeof lomba === "string" ? lomba : "" };
}

export async function generateMetadata({ searchParams }: PageProps<"/koreksi">): Promise<Metadata> {
  const { kind } = await readParams(searchParams);
  return { title: TEXT[kind].title, description: TEXT[kind].intro };
}

export default async function CorrectionPage({ searchParams }: PageProps<"/koreksi">) {
  const { kind, slug } = await readParams(searchParams);
  const text = TEXT[kind];
  const query = new URLSearchParams({ ...(slug && { lomba: slug }), ...(kind === "correction" && { jenis: "hapus" }) });

  return (
    <div className={page}>
      <div className="max-w-2xl">
        <h1 className={pageTitle}>{text.title}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{text.intro}</p>
        <p className="mt-2 mb-8">
          <Link href={`/koreksi?${query}`} className={link}>
            {text.other}
          </Link>
        </p>
        <ActionForm key={kind} action={submitForm.bind(null, kind)}>
          <TextField
            label="Alamat halaman lomba di portal ini"
            name="lombaSlug"
            required
            defaultValue={slug}
            hint="Salin dari kolom alamat browser saat halaman lombanya terbuka."
          />
          <TextArea label={text.message} name="message" required maxLength={1000} hint="10 sampai 1.000 karakter." />
          {kind === "correction" && (
            <TextField label="Tautan bukti" name="evidenceUrl" type="url" hint="Misalnya pengumuman panitia. Boleh dikosongkan." />
          )}
          <ContactFields submitLabel={text.submit} />
        </ActionForm>
      </div>
    </div>
  );
}
