import { expect, test } from "vitest";
import { lombaSlug, uniqueSlug } from "./slug";

test.each([
  ["Lomba Esai & Poster: \"Énergi\"", 2026, "lomba-esai-dan-poster-energi-2026"],
  ["Gemastik 2026", 2026, "gemastik-2026"],
  ["Gemastik", null, "gemastik"],
  ["競賽", 2026, "lomba-2026"],
])("%s", (title, year, expected) => expect(lombaSlug(title, year)).toBe(expected));

test("judul panjang dipotong di batas kata dan tetap memuat tahun", () => {
  const slug = lombaSlug("kompetisi ".repeat(20), 2026);
  expect(slug.length).toBeLessThanOrEqual(80);
  expect(slug).toMatch(/^(kompetisi-)+2026$/);
  expect(lombaSlug("a".repeat(200), 2026)).toHaveLength(80);
});

test("slug yang sudah dipakai diberi nomor berikutnya", () => {
  expect(uniqueSlug("a", new Set())).toBe("a");
  expect(uniqueSlug("a", new Set(["a", "a-2"]))).toBe("a-3");
});
