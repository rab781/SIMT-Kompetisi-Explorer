import { expect, test } from "vitest";
import { changeFilter, filterToSearchParams, parseLombaFilter, searchKeywords } from "./filter";

const empty = parseLombaFilter({});

test("tanpa parameter memakai nilai bawaan dan URL kosong", () => {
  expect(empty).toEqual({
    query: "", educationLevels: [], fields: [], feeType: null, format: null,
    provinceCode: null, participation: null, page: 1,
  });
  expect(filterToSearchParams(empty).toString()).toBe("");
});

test("semua filter dan kata kunci bertahan setelah ditulis lalu dibaca dari URL", () => {
  const filter = parseLombaFilter({
    q: " esai   data ", jenjang: ["s1", "d3"], bidang: "data,riset", biaya: "free", format: "online",
    provinsi: "32", peserta: "team", page: "3",
  });
  expect(filter).toEqual({
    query: "esai data", educationLevels: ["d3", "s1"], fields: ["data", "riset"], feeType: "free",
    format: "online", provinceCode: "32", participation: "team", page: 3,
  });
  expect(parseLombaFilter(Object.fromEntries(filterToSearchParams(filter)))).toEqual(filter);
});

test("nilai tidak valid dibuang tanpa menggagalkan filter lain", () => {
  expect(parseLombaFilter({ jenjang: "sma,s1", biaya: "murah", provinsi: "99", page: "-2", format: "online" }))
    .toEqual({ ...empty, educationLevels: ["s1"], format: "online" });
  for (const page of ["0", "1.5", "abc", "99999", ""]) expect(parseLombaFilter({ page }).page).toBe(1);
  expect(parseLombaFilter({ q: "a".repeat(500) }).query).toHaveLength(100);
});

test("mengubah filter kembali ke halaman 1 dan mempertahankan filter lain", () => {
  const filter = parseLombaFilter({ q: "esai", page: "4" });
  expect(changeFilter(filter, { feeType: "free" })).toEqual({ ...filter, feeType: "free", page: 1 });
});

test.each([
  ["lomba esai", "esai"],
  ["Kompetisi Debat Lomba", "Debat"],
  ["perlombaan robot", "perlombaan robot"],
  ["lomba", null],
  ["", null],
])("kata kunci %j dicari sebagai %j", (query, expected) => expect(searchKeywords(query)).toBe(expected));
