import { EDUCATION_LEVELS, FEE_TYPES, FIELDS, FORMATS, PARTICIPATIONS } from "@portal-lomba/domain";
import { CheckboxGroup, SelectField, TextArea, TextField } from "@/components/ui/form-controls";
import { sectionTitle } from "@/components/ui/styles";
import { FEE_LABELS, FIELD_LABELS, FORMAT_LABELS, LEVEL_LABELS, PARTICIPATION_LABELS, UNKNOWN } from "./labels";
import type { LombaFormValues } from "./lomba-form";
import { options, provinceOptions } from "./options";

const pair = "grid items-start gap-5 sm:grid-cols-2";

/** Isian fakta lomba, dipakai formulir publik dan admin. `strict` menandai isian yang wajib bagi pengirim. */
export function LombaFields({ values = {}, strict = false }: { values?: Partial<LombaFormValues>; strict?: boolean }) {
  return (
    <>
      <h2 className={sectionTitle}>Lomba</h2>
      <TextField label="Judul lomba" name="title" required defaultValue={values.title} maxLength={200} />
      <TextField label="Nama penyelenggara" name="organizerName" required={strict} defaultValue={values.organizerName ?? ""} maxLength={200} />
      <TextField label="Situs resmi lomba" name="officialUrl" type="url" required={strict} defaultValue={values.officialUrl ?? ""} hint="Contoh: https://kampus.ac.id/lomba-esai" />
      <TextArea label="Ringkasan" name="summary" defaultValue={values.summary ?? ""} maxLength={500} hint="Paling banyak 500 karakter, dengan kalimat sendiri." />
      <CheckboxGroup label="Bidang" name="fields" wide required={strict} items={options(FIELDS, FIELD_LABELS)} selected={values.fields ?? []} />

      <h2 className={`${sectionTitle} pt-4`}>Tanggal</h2>
      <div className={pair}>
        <TextField label="Pendaftaran dibuka" name="registrationOpensAt" type="date" defaultValue={values.registrationOpensAt} />
        <span className="hidden sm:block" />
        <TextField label="Tenggat pendaftaran" name="registrationClosesAt" type="date" required={strict} defaultValue={values.registrationClosesAt} />
        <TextField label="Jam tenggat (WIB)" name="registrationClosesTime" type="time" defaultValue={values.registrationClosesTime} hint="Kosongkan bila panitia tidak menyebutkan jam." />
        <TextField label="Mulai pelaksanaan" name="startsAt" type="date" defaultValue={values.startsAt} />
        <TextField label="Selesai pelaksanaan" name="endsAt" type="date" defaultValue={values.endsAt} />
      </div>

      <h2 className={`${sectionTitle} pt-4`}>Peserta</h2>
      <CheckboxGroup label="Jenjang mahasiswa yang boleh ikut" name="educationLevels" wide required={strict} items={options(EDUCATION_LEVELS, LEVEL_LABELS)} selected={values.educationLevels ?? []} />
      <SelectField label="Jenis peserta" name="participation" items={options(PARTICIPATIONS, PARTICIPATION_LABELS)} emptyLabel={UNKNOWN} defaultValue={values.participation ?? ""} />
      <div className={pair}>
        <TextField label="Anggota tim paling sedikit" name="teamMin" type="number" min={1} max={100} defaultValue={values.teamMin ?? ""} />
        <TextField label="Anggota tim paling banyak" name="teamMax" type="number" min={1} max={100} defaultValue={values.teamMax ?? ""} />
      </div>

      <h2 className={`${sectionTitle} pt-4`}>Biaya dan tempat</h2>
      <SelectField label="Biaya" name="feeType" items={options(FEE_TYPES, FEE_LABELS)} emptyLabel={UNKNOWN} defaultValue={values.feeType ?? ""} />
      <div className={pair}>
        <TextField label="Biaya terendah (rupiah)" name="feeMin" type="number" min={0} defaultValue={values.feeMin ?? ""} hint="Angka saja, contoh: 50000" />
        <TextField label="Biaya tertinggi (rupiah)" name="feeMax" type="number" min={0} defaultValue={values.feeMax ?? ""} />
      </div>
      <div className={pair}>
        <SelectField label="Format" name="format" items={options(FORMATS, FORMAT_LABELS)} emptyLabel={UNKNOWN} defaultValue={values.format ?? ""} />
        <SelectField label="Provinsi" name="provinceCode" items={provinceOptions} emptyLabel={UNKNOWN} defaultValue={values.provinceCode ?? ""} />
      </div>
    </>
  );
}
