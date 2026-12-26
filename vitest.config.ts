import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.join(import.meta.dirname, "apps/web") } },
  test: { include: ["packages/*/src/**/*.test.ts", "apps/web/{app,components,features}/**/*.test.{ts,tsx}"] },
});
