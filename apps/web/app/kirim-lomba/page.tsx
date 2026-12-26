import type { Metadata } from "next";
import { connection } from "next/server";
import { ActionForm } from "@/components/ui/action-form";
import { page, pageTitle, sectionTitle } from "@/components/ui/styles";
import { submitForm } from "@/features/kiriman/actions";
import { ContactFields } from "@/features/kiriman/contact-fields";
import { LombaFields } from "@/features/lomba/lomba-fields";

export const metadata: Metadata = {
  title: "Kirim lomba",
  description: "Penyelenggara dapat mengirim lomba mahasiswa tanpa biaya.",
  alternates: { canonical: "/kirim-lomba" },
};

export default async function SubmitLombaPage() {
  await connection();
  return (
    <div className={page}>
      <div className="max-w-2xl">
        <h1 className={pageTitle}>Kirim lomba</h1>
        <p className="mt-3 mb-8 text-lg text-muted-foreground">
          Tanpa biaya. Lomba harus menerima mahasiswa, dan akan tampil setelah diperiksa admin.
        </p>
        <ActionForm action={submitForm.bind(null, "new")}>
          <LombaFields strict />
          <h2 className={`${sectionTitle} pt-4`}>Kontak</h2>
          <ContactFields submitLabel="Kirim lomba" />
        </ActionForm>
      </div>
    </div>
  );
}
