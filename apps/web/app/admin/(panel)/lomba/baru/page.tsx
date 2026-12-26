import { pageTitle } from "@/components/ui/styles";
import { LombaEditor } from "@/features/admin/lomba-editor";

export const metadata = { title: "Tambah lomba" };

export default function NewLombaPage() {
  return (
    <div className="max-w-3xl">
      <h1 className={pageTitle}>Tambah lomba</h1>
      <p className="mt-3 mb-8 text-lg text-muted-foreground">
        Isi dari situs resmi penyelenggara. Kosongkan nilai yang tidak disebutkan di sana.
      </p>
      <LombaEditor submitLabel="Tambah lomba" />
    </div>
  );
}
