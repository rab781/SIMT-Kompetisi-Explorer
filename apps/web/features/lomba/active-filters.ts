import { changeFilter, filterToSearchParams, PROVINCES, type LombaFilter } from "@portal-lomba/domain";
import { FEE_LABELS, FIELD_LABELS, FORMAT_LABELS, LEVEL_LABELS, PARTICIPATION_LABELS } from "./labels";

export function catalogUrl(filter: LombaFilter): string {
  const params = filterToSearchParams(filter).toString();
  return params ? `/lomba?${params}` : "/lomba";
}

/** Filter yang sedang dipakai, masing-masing dengan alamat katalog tanpa filter itu. */
export function activeFilters(filter: LombaFilter): { label: string; removeUrl: string }[] {
  const without = (label: string, change: Parameters<typeof changeFilter>[1]) => ({
    label,
    removeUrl: catalogUrl(changeFilter(filter, change)),
  });
  const { query, educationLevels, fields, feeType, format, provinceCode, participation } = filter;
  return [
    ...(query ? [without(`“${query}”`, { query: "" })] : []),
    ...educationLevels.map((level) =>
      without(LEVEL_LABELS[level], { educationLevels: educationLevels.filter((item) => item !== level) })),
    ...fields.map((field) => without(FIELD_LABELS[field], { fields: fields.filter((item) => item !== field) })),
    ...(feeType ? [without(FEE_LABELS[feeType], { feeType: null })] : []),
    ...(format ? [without(FORMAT_LABELS[format], { format: null })] : []),
    ...(provinceCode ? [without(PROVINCES[provinceCode], { provinceCode: null })] : []),
    ...(participation ? [without(PARTICIPATION_LABELS[participation], { participation: null })] : []),
  ];
}
