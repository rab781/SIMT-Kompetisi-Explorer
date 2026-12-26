import { requireEnv } from "./env";

export const SITE_URL = process.env.SITE_URL ?? "http://localhost:3200";
export const absoluteUrl = (path: string): string => new URL(path, SITE_URL).href;

/** Pengelola portal yang tampil di halaman Kontak dan Kebijakan privasi. */
export const operator = () => ({ name: requireEnv("OPERATOR_NAME"), email: requireEnv("CONTACT_EMAIL") });
