"use client";

import { useEffect } from "react";
import { Notice } from "@/components/ui/notice";
import { button, page } from "@/components/ui/styles";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <div className={page}>
      <Notice as="h1" title="Data lomba tidak dapat dimuat">
        <p>Sambungan ke data sedang bermasalah. Coba lagi beberapa saat lagi.</p>
        <button type="button" onClick={retry} className={button.primary}>
          Coba lagi
        </button>
      </Notice>
    </div>
  );
}
