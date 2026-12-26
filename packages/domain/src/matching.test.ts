import { describe, expect, test } from "vitest";
import { decideMatch, deriveEditionYear, titleSimilarity, type MatchCandidate } from "./matching";

const base: MatchCandidate = {
  id: "a",
  title: "Lomba Esai Nasional 2026",
  officialUrl: "https://contoh.id/esai",
  editionYear: 2026,
  registrationClosesAt: new Date("2026-10-30T16:59:59Z"),
};
const { id: _, ...draft } = base;

describe("decideMatch", () => {
  test("URL dan edisi sama digabung walaupun judul berbeda", () => {
    expect(decideMatch({ ...draft, title: "Esai Mahasiswa", officialUrl: "http://www.contoh.id/esai/?utm_source=ig" }, [base]))
      .toEqual({ action: "merge", lombaId: "a" });
  });
  test("edisi berbeda menjadi data baru walaupun URL sama", () => {
    expect(decideMatch({ ...draft, editionYear: 2027 }, [base])).toEqual({ action: "create" });
  });
  test("URL sama tetapi edisi tidak diketahui masuk tinjauan", () => {
    expect(decideMatch({ ...draft, editionYear: null }, [base])).toEqual({ action: "review", lombaIds: ["a"] });
  });
  test("beranda yang sama tidak cukup untuk menggabungkan", () => {
    const home = { officialUrl: "https://contoh.id/" };
    expect(decideMatch({ ...draft, ...home }, [{ ...base, ...home }])).toEqual({ action: "review", lombaIds: ["a"] });
    expect(decideMatch({ ...draft, ...home, title: "Debat Hukum" }, [{ ...base, ...home }])).toEqual({ action: "create" });
  });
  test("judul mirip ditinjau hanya bila tenggat berselisih paling lama 7 hari", () => {
    const other = { ...draft, officialUrl: null };
    const closes = (value: string) => ({ ...other, registrationClosesAt: new Date(value) });
    expect(decideMatch(closes("2026-11-06T16:59:59Z"), [base]).action).toBe("review");
    expect(decideMatch(closes("2026-11-06T17:00:00Z"), [base]).action).toBe("create");
    expect(decideMatch({ ...other, registrationClosesAt: null }, [base]).action).toBe("review");
  });
  test("dua kecocokan pasti tidak dipilih otomatis", () => {
    expect(decideMatch(draft, [base, { ...base, id: "b" }])).toEqual({ action: "review", lombaIds: ["a", "b"] });
  });
  test("tanpa kandidat menjadi data baru", () => {
    expect(decideMatch(draft, [])).toEqual({ action: "create" });
  });
});

// Nilai pembanding diambil dari similarity() di PostgreSQL 17 dengan pg_trgm.
test.each([
  ["word", "two words", 0.363636],
  ["Lomba Esai Nasional 2026", "Lomba Esai Tingkat Nasional 2026", 0.757576],
  ["Olimpiade Sains!", "olimpiade  sains mahasiswa", 0.615385],
  ["", "", 0],
])("titleSimilarity sama dengan pg_trgm: %j dan %j", (a, b, expected) => {
  expect(titleSimilarity(a, b)).toBeCloseTo(expected, 5);
});

test.each([
  ["Gemastik 2026", "2027-01-10T00:00:00Z", 2026],
  ["Gemastik", "2026-12-31T18:00:00Z", 2027],
  ["Lomba 2026/2027", "2026-12-01T00:00:00Z", null],
  ["Gemastik", null, null],
])("deriveEditionYear: %s", (title, closes, expected) => {
  expect(deriveEditionYear(title, closes ? new Date(closes) : null)).toBe(expected);
});
