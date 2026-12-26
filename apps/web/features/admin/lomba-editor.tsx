import { PUBLICATION_STATUSES } from "@portal-lomba/domain";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { SelectField, TextField } from "@/components/ui/form-controls";
import { sectionTitle } from "@/components/ui/styles";
import { LombaFields } from "@/features/lomba/lomba-fields";
import { toFormValues, type LombaFormSource } from "@/features/lomba/lomba-form";
import { options } from "@/features/lomba/options";
import { saveLomba } from "./actions";
import { PUBLICATION_LABELS } from "./labels";
import { listOrganizers, type AdminLomba } from "./queries";

/** Formulir lengkap admin: lomba baru, suntingan, atau persetujuan tinjauan. */
export async function LombaEditor({
  source, lomba, reviewId = null, submitLabel,
}: { source?: LombaFormSource; lomba?: AdminLomba; reviewId?: string | null; submitLabel: string }) {
  const organizers = await listOrganizers();
  const values = lomba ?? source;
  const sameName = organizers.filter((item) => item.name.toLowerCase() === values?.organizerName?.trim().toLowerCase());
  // Nama yang sama belum tentu penyelenggara yang sama, jadi pilihan ini dapat diganti admin.
  const organizer = lomba ? (lomba.organizerId ?? "") : sameName.length === 1 ? sameName[0]!.id : values?.organizerName ? "new" : "";
  const students = lomba ? lomba.openToStudents : source ? true : null;

  return (
    <ActionForm action={saveLomba.bind(null, { lombaId: lomba?.id ?? null, reviewId })}>
      <LombaFields values={values && toFormValues(values)} />
      <h2 className={`${sectionTitle} pt-4`}>Pengaturan admin</h2>
      <SelectField
        label="Profil penyelenggara"
        name="organizer"
        defaultValue={organizer}
        emptyLabel="Tanpa profil"
        items={[["new", "Buat profil baru dari nama di atas"], ...organizers.map(({ id, name, website }) => [id, website ? `${name} (${website})` : name] as const)]}
      />
      <TextField label="Situs penyelenggara" name="organizerWebsite" type="url" hint="Hanya dipakai bila membuat profil baru." />
      <SelectField
        label="Menerima mahasiswa"
        name="openToStudents"
        defaultValue={students === null ? "" : students ? "yes" : "no"}
        emptyLabel="Belum diketahui"
        items={[["yes", "Ya"], ["no", "Tidak"]]}
      />
      <SelectField
        label="Status terbit"
        name="publicationStatus"
        defaultValue={reviewId ? "published" : (lomba?.publicationStatus ?? "published")}
        items={options(PUBLICATION_STATUSES, PUBLICATION_LABELS)}
      />
      {lomba && (
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" name="verified" value="yes" className="size-5 shrink-0 accent-primary" />
          Saya sudah mencocokkan data ini dengan situs resmi hari ini
        </label>
      )}
      <SubmitButton>{submitLabel}</SubmitButton>
    </ActionForm>
  );
}
