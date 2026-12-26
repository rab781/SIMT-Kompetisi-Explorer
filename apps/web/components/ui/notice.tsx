import type { ReactNode } from "react";

/** Pesan di tengah halaman untuk keadaan kosong, galat, dan tidak ditemukan. */
export function Notice({ title, as: Title = "h2", children }: { title: string; as?: "h1" | "h2"; children: ReactNode }) {
  return (
    <div className="rounded-lg bg-muted p-6 sm:p-8">
      <Title className="text-xl font-bold">{title}</Title>
      <div className="mt-2 max-w-prose space-y-4">{children}</div>
    </div>
  );
}
