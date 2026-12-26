import path from "node:path";
import type { NextConfig } from "next";

const turnstile = "https://challenges.cloudflare.com";
const development = process.env.NODE_ENV === "development";

// 'unsafe-inline' dibutuhkan skrip bawaan Next.js. Nonce lebih ketat, tetapi proxy.ts harus berjalan di semua halaman.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${turnstile}${development ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  `frame-src ${turnstile}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const root = path.join(__dirname, "../..");

const config: NextConfig = {
  // Hanya Dockerfile yang memakai standalone; `next start` untuk test tidak mendukungnya.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  outputFileTracingRoot: root,
  transpilePackages: ["@portal-lomba/domain"],
  turbopack: { root },
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
  ],
};

export default config;
