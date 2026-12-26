"use client";

import {
  startTransition, useActionState, useContext, useEffect, useRef, type FormEvent, type ReactNode,
} from "react";
import { FormContext, type FormState } from "./form-context";
import { Notice } from "./notice";
import { button } from "./styles";

/** Formulir untuk server action. Isian tidak dikosongkan saat ada galat, dan fokus pindah ke isian pertama yang salah. */
export function ActionForm({
  action, children, className = "space-y-5",
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  children: ReactNode;
  className?: string;
}) {
  const [state, dispatch, pending] = useActionState(action, {});
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = root.current?.querySelector<HTMLElement>("[aria-invalid=true]") ?? root.current?.querySelector<HTMLElement>("[data-result]");
    target?.focus();
  }, [state]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  }

  const errorCount = Object.keys(state.errors ?? {}).length;
  const message = state.message ?? (errorCount > 0 ? `${errorCount} isian perlu diperbaiki.` : null);
  return (
    <div ref={root}>
      {state.done ? (
        <div data-result tabIndex={-1} className="outline-none">
          <Notice title={state.done.title}>
            <p>{state.done.text}</p>
          </Notice>
        </div>
      ) : (
        <FormContext value={{ state, pending }}>
          {/* noValidate: pesan galat berbahasa Indonesia ditulis oleh server. */}
          <form onSubmit={submit} noValidate className={className}>
            {children}
            {message && (
              <p role="alert" data-result tabIndex={-1} className="border-l-8 border-danger bg-muted p-4 font-semibold outline-none">
                {message}
              </p>
            )}
          </form>
        </FormContext>
      )}
    </div>
  );
}

export function SubmitButton({
  children, variant = "primary", confirm,
}: { children: ReactNode; variant?: keyof typeof button; confirm?: string }) {
  const { pending } = useContext(FormContext);
  return (
    <button
      type="submit"
      disabled={pending}
      className={button[variant]}
      onClick={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      {pending ? "Menyimpan…" : children}
    </button>
  );
}
