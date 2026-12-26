import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { button, page } from "@/components/ui/styles";
import { signOut } from "@/features/admin/actions";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false } };

const LINKS = [
  ["/admin", "Tinjauan"],
  ["/admin/lomba", "Lomba"],
  ["/admin/sumber", "Sumber"],
  ["/admin/riwayat", "Riwayat"],
] as const;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { name } = await requireAdmin();
  return (
    <div className={page}>
      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border pb-4">
        <nav aria-label="Admin" className="flex flex-wrap gap-x-6">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="flex min-h-11 items-center font-semibold text-primary hover:underline">
              {label}
            </Link>
          ))}
        </nav>
        <form action={signOut} className="flex items-center gap-3 sm:ml-auto">
          <span className="text-muted-foreground">{name}</span>
          <button type="submit" className={button.outline}>Keluar</button>
        </form>
      </div>
      {children}
    </div>
  );
}
