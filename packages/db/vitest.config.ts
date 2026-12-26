import { defineConfig } from "vitest/config";

// Semua berkas memakai satu database, jadi dijalankan berurutan agar tidak saling mengunci.
export default defineConfig({ test: { include: ["test/**/*.test.ts"], fileParallelism: false } });
