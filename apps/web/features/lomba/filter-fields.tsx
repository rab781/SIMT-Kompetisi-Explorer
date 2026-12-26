import { EDUCATION_LEVELS, FEE_TYPES, FIELDS, FORMATS, type LombaFilter } from "@portal-lomba/domain";
import { CheckboxGroup, SelectField, TextField } from "@/components/ui/form-controls";
import { FEE_LABELS, FIELD_LABELS, FORMAT_LABELS, LEVEL_LABELS, PARTICIPATION_LABELS } from "./labels";
import { options, provinceOptions } from "./options";

export function SearchInput({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <div className="flex-1">
      <TextField label="Judul, penyelenggara, atau bidang" type="search" name="q" defaultValue={defaultValue} maxLength={100} />
    </div>
  );
}

export function FilterFields({ filter }: { filter: LombaFilter }) {
  const select = (label: string, name: string, items: ReturnType<typeof options>, selected: string | null) => (
    <SelectField label={label} name={name} items={items} defaultValue={selected ?? ""} emptyLabel="Semua" />
  );
  return (
    <>
      <CheckboxGroup label="Jenjang kuliah" name="jenjang" items={options(EDUCATION_LEVELS, LEVEL_LABELS)} selected={filter.educationLevels} />
      <CheckboxGroup label="Bidang" name="bidang" items={options(FIELDS, FIELD_LABELS)} selected={filter.fields} />
      {select("Biaya", "biaya", options(FEE_TYPES, FEE_LABELS), filter.feeType)}
      {select("Format", "format", options(FORMATS, FORMAT_LABELS), filter.format)}
      {select("Provinsi", "provinsi", provinceOptions, filter.provinceCode)}
      {select("Peserta", "peserta", options(["individual", "team"], PARTICIPATION_LABELS), filter.participation)}
    </>
  );
}
