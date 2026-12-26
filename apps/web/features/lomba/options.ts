import { PROVINCES } from "@portal-lomba/domain";
import type { Option } from "@/components/ui/form-controls";

export const options = <T extends string>(values: readonly T[], labels: Record<T, string>): Option[] =>
  values.map((value) => [value, labels[value]]);

export const provinceOptions: Option[] = Object.entries(PROVINCES).sort(([, a], [, b]) => a.localeCompare(b, "id"));
