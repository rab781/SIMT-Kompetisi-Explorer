import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { requireEnv } from "./env";

/** Klien dengan sesi pengguna. Cookie tidak dapat dibaca JavaScript karena browser tidak pernah memanggil Supabase. */
export const sessionClient = (cookieMethods: CookieMethodsServer) =>
  createServerClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_PUBLISHABLE_KEY"), {
    cookies: cookieMethods,
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" },
  });

export async function sessionDb() {
  const store = await cookies();
  return sessionClient({
    getAll: () => store.getAll(),
    setAll: (list) => {
      try {
        for (const { name, value, options } of list) store.set(name, value, options);
      } catch {
        // Server Component tidak dapat menulis cookie; proxy.ts yang memperbaruinya.
      }
    },
  });
}

/**
 * Wajib dipanggil di setiap halaman, query, dan action admin; layout saja tidak cukup.
 * RLS dan fungsi admin_* di database memeriksa hal yang sama sekali lagi.
 */
export const requireAdmin = cache(async () => {
  const db = await sessionDb();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) redirect("/admin/masuk");
  const { data, error } = await db.from("admins").select("name").eq("user_id", auth.user.id).maybeSingle();
  if (error) throw new Error(`Akses admin gagal diperiksa: ${error.message}`);
  if (!data) redirect("/admin/masuk?ditolak=1");
  return { db, name: data.name as string, now: new Date() };
});
