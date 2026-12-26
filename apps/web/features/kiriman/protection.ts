import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { requireEnv } from "@/lib/env";

/** Memeriksa token ke Cloudflare. Bila layanannya tidak dapat dihubungi, kiriman ditolak. */
export async function passesTurnstile(token: string): Promise<boolean> {
  if (!token) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: requireEnv("TURNSTILE_SECRET_KEY"), response: token }),
      signal: AbortSignal.timeout(8000),
    });
    return ((await response.json()) as { success?: boolean }).success === true;
  } catch (error) {
    console.error("Turnstile tidak dapat diperiksa", error);
    return false;
  }
}

/**
 * Sidik IP pengirim untuk pembatasan; IP aslinya tidak disimpan.
 * Cloudflare selalu menimpa `cf-connecting-ip`, sedangkan `x-forwarded-for` hanya ditambahi sehingga awalnya dapat dipalsukan.
 * Keduanya hanya dapat dipercaya bila portal tidak dapat dibuka tanpa melewati Cloudflare, seperti pada compose.yaml.
 */
export async function senderHash(): Promise<string> {
  const list = await headers();
  const ip = list.get("cf-connecting-ip") || list.get("x-forwarded-for")?.split(",")[0]?.trim() || "tidak-diketahui";
  return createHmac("sha256", requireEnv("SUPABASE_SERVICE_ROLE_KEY")).update(ip).digest("hex");
}
