import { parseLombaFilter } from "@portal-lomba/domain";
import { expect, test } from "vitest";
import { activeFilters, catalogUrl } from "./active-filters";

test("setiap filter dapat dihapus sendiri dan kembali ke halaman 1", () => {
  const filter = parseLombaFilter({ q: "esai", bidang: "data,riset", provinsi: "35", page: "3" });
  expect(activeFilters(filter)).toEqual([
    { label: "“esai”", removeUrl: "/lomba?bidang=data%2Criset&provinsi=35" },
    { label: "Data", removeUrl: "/lomba?q=esai&bidang=riset&provinsi=35" },
    { label: "Riset", removeUrl: "/lomba?q=esai&bidang=data&provinsi=35" },
    { label: "Jawa Timur", removeUrl: "/lomba?q=esai&bidang=data%2Criset" },
  ]);
});

test("katalog tanpa filter memakai alamat pendek", () => {
  expect(activeFilters(parseLombaFilter({}))).toEqual([]);
  expect(catalogUrl(parseLombaFilter({}))).toBe("/lomba");
});
