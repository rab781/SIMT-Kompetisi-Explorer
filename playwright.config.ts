import { execSync } from "node:child_process";
import { defineConfig, devices } from "@playwright/test";

// Kunci rahasia database lokal. Disimpan di env agar proses worker tidak menjalankan CLI lagi.
process.env.E2E_SECRET_KEY ??= /^SECRET_KEY="?([^"\r\n]+)/m.exec(
  execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }),
)?.[1];

const port = 3217;
const brokenPort = 3218;
// Server yang sama, tetapi databasenya tidak terjangkau. Harus sama dengan BROKEN_PORT di e2e/seed.ts.

const env = {
  SUPABASE_URL: "http://127.0.0.1:54321",
  // Kunci bawaan Supabase lokal, sama di semua komputer.
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH",
  SUPABASE_SERVICE_ROLE_KEY: process.env.E2E_SECRET_KEY ?? "",
  OPERATOR_NAME: "Pengelola Uji",
  CONTACT_EMAIL: "pengelola@test.invalid",
  // Kunci uji Cloudflare yang selalu lolos.
  TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
  TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
};
// Menguji hasil build, jadi jalankan `npm run build` lebih dulu.
const server = (onPort: number, env: Record<string, string>) => ({
  command: `node node_modules/next/dist/bin/next start apps/web --port ${onPort}`,
  port: onPort,
  reuseExistingServer: false,
  env,
});

export default defineConfig({
  testDir: "apps/web/e2e",
  globalSetup: "./apps/web/e2e/seed.ts",
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "ponsel", use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 740 } } },
  ],
  webServer: [server(port, env), server(brokenPort, { ...env, SUPABASE_URL: "http://127.0.0.1:9" })],
});
