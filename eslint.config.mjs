import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const forbid = (...packages) => ({
  "no-restricted-imports": [
    "error",
    { patterns: packages.map((name) => ({ group: [`@portal-lomba/${name}`, `@portal-lomba/${name}/*`] })) },
  ],
});

export default defineConfig([
  globalIgnores(["**/.next/**", "**/next-env.d.ts", "legacy/**", "playwright-report/**", "test-results/**"]),
  ...nextVitals,
  ...nextTs,
  { files: ["**/*.{ts,tsx,mjs}"], rules: { "@typescript-eslint/no-unused-vars": ["warn", { ignoreRestSiblings: true }] } },
  { settings: { next: { rootDir: "apps/web" } } },
  // Batas antar-paket dari .kiro/steering/structure.md.
  { files: ["packages/domain/**"], rules: forbid("db", "scraper", "web") },
  { files: ["packages/db/**"], rules: forbid("scraper", "web") },
  { files: ["packages/scraper/**"], rules: forbid("web") },
  { files: ["apps/web/**"], rules: forbid("scraper") },
]);
