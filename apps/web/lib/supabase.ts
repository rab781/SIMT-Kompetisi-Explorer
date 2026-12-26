import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { requireEnv } from "./env";

const connect = (keyName: string) =>
  createClient(requireEnv("SUPABASE_URL"), requireEnv(keyName), { auth: { persistSession: false, autoRefreshToken: false } });

/**
 * Membaca data publik sebagai peran `anon`, jadi RLS berlaku.
 * `now` dibuat per permintaan karena status lomba berubah seiring waktu dan tidak boleh ikut cache build.
 */
export async function publicDb() {
  await connection();
  return { db: connect("SUPABASE_PUBLISHABLE_KEY"), now: new Date() };
}

/** Melewati RLS. Hanya untuk menyimpan kiriman yang sudah divalidasi dan lolos Turnstile. */
export const serverDb = () => connect("SUPABASE_SERVICE_ROLE_KEY");
