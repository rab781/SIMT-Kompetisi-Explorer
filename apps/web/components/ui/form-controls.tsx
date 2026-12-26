"use client";

import { useContext, useId, type ComponentProps, type ReactNode } from "react";
import { FormContext } from "./form-context";
import { field } from "./styles";

export type Option = readonly [value: string, label: string];

/** Pesan galat dan petunjuk sebuah isian, beserta atribut yang menghubungkannya. */
function useFieldText(name: string, hint?: ReactNode) {
  const id = useId();
  const error = useContext(FormContext).state.errors?.[name];
  return {
    attributes: { "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? id : undefined },
    text: (error || hint) && (
      <span id={id} className="mt-1 block text-sm">
        {error && <strong className="block font-semibold text-danger">{error}</strong>}
        {hint && <span className="text-muted-foreground">{hint}</span>}
      </span>
    ),
  };
}

type Common = { label: string; name: string; hint?: ReactNode };

function Label({ label, required }: { label: string; required?: boolean }) {
  return (
    <span className="font-semibold">
      {label}
      {required && <span className="font-normal text-muted-foreground"> (wajib)</span>}
    </span>
  );
}

export function TextField({ label, name, hint, ...input }: Common & Omit<ComponentProps<"input">, "name">) {
  const { attributes, text } = useFieldText(name, hint);
  return (
    <div>
      <label className="block">
        <Label label={label} required={input.required} />
        <input name={name} className={`${field} mt-1 aria-invalid:border-danger`} {...attributes} {...input} />
      </label>
      {text}
    </div>
  );
}

export function TextArea({ label, name, hint, ...input }: Common & Omit<ComponentProps<"textarea">, "name">) {
  const { attributes, text } = useFieldText(name, hint);
  return (
    <div>
      <label className="block">
        <Label label={label} required={input.required} />
        <textarea name={name} rows={4} className={`${field} mt-1 py-2 aria-invalid:border-danger`} {...attributes} {...input} />
      </label>
      {text}
    </div>
  );
}

export function SelectField({
  label, name, hint, items, emptyLabel, ...input
}: Common & Omit<ComponentProps<"select">, "name"> & { items: Option[]; emptyLabel?: string }) {
  const { attributes, text } = useFieldText(name, hint);
  return (
    <div>
      <label className="block">
        <Label label={label} required={input.required} />
        <select name={name} className={`${field} mt-1 aria-invalid:border-danger`} {...attributes} {...input}>
          {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
          {items.map(([value, itemLabel]) => (
            <option key={value} value={value}>
              {itemLabel}
            </option>
          ))}
        </select>
      </label>
      {text}
    </div>
  );
}

export function CheckboxGroup({
  label, name, hint, items, selected, required, wide,
}: Common & { items: Option[]; selected: readonly string[]; required?: boolean; wide?: boolean }) {
  const { attributes, text } = useFieldText(name, hint);
  return (
    <fieldset aria-describedby={attributes["aria-describedby"]}>
      <legend>
        <Label label={label} required={required} />
      </legend>
      <div className={`mt-1 grid grid-cols-2 gap-x-3 ${wide ? "sm:grid-cols-4" : ""}`}>
        {items.map(([value, itemLabel], index) => (
          <label key={value} className="flex min-h-9 items-center gap-2">
            <input
              type="checkbox"
              name={name}
              value={value}
              defaultChecked={selected.includes(value)}
              aria-invalid={index === 0 ? attributes["aria-invalid"] : undefined}
              className="size-5 shrink-0 accent-primary"
            />
            {itemLabel}
          </label>
        ))}
      </div>
      {text}
    </fieldset>
  );
}
