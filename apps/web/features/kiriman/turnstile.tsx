"use client";

import Script from "next/script";
import { useContext, useEffect, useRef, useState } from "react";
import { FormContext } from "@/components/ui/form-context";

type Turnstile = {
  render(element: HTMLElement, options: { sitekey: string; language: string }): string;
  reset(id: string): void;
  remove(id: string): void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

/** Pemeriksaan bot dari Cloudflare. Token hanya berlaku sekali, jadi diperbarui setelah server memeriksanya. */
export function TurnstileWidget({ siteKey }: { siteKey: string }) {
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const { state } = useContext(FormContext);

  useEffect(() => {
    if (!ready || !container.current || !window.turnstile) return;
    const { turnstile } = window;
    const id = turnstile.render(container.current, { sitekey: siteKey, language: "id" });
    widget.current = id;
    return () => {
      widget.current = null;
      turnstile.remove(id);
    };
  }, [ready, siteKey]);

  useEffect(() => {
    if (state.tokenUsed && widget.current) window.turnstile?.reset(widget.current);
  }, [state]);

  return (
    <div>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setReady(true)} />
      <div ref={container} className="min-h-[65px]" />
      <noscript>Aktifkan JavaScript untuk mengirim formulir ini.</noscript>
    </div>
  );
}
