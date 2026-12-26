import { describe, expect, test } from "vitest";
import { parseIndonesianDate } from "./dates";
import { lombaDraftSchema, studentEligibility } from "./lomba";

const draft = {
  externalId: "123",
  sourceUrl: "https://sumber.id/lomba/123",
  title: "  Lomba   Esai 2026 ",
  organizerName: null,
  officialUrl: null,
  summary: null,
  registrationOpensAt: null,
  registrationClosesAt: parseIndonesianDate("30 Oktober 2026"),
  startsAt: null,
  endsAt: null,
  openToStudents: null,
  educationLevels: ["s1", "s1"],
  fields: [],
  feeType: null,
  feeMin: null,
  feeMax: null,
  format: null,
  provinceCode: null,
  participation: null,
  teamMin: null,
  teamMax: null,
};
const issues = (change: object) =>
  lombaDraftSchema.safeParse({ ...draft, ...change }).error?.issues.map((issue) => issue.path.join(".")) ?? [];

describe("lombaDraftSchema", () => {
  test("menerima data yang belum lengkap dan merapikannya", () => {
    expect(lombaDraftSchema.parse(draft)).toMatchObject({ title: "Lomba Esai 2026", educationLevels: ["s1"] });
  });

  test("field yang lupa diisi adapter ditolak, bukan dianggap kosong", () => {
    const { registrationClosesAt: _, ...incomplete } = draft;
    expect(lombaDraftSchema.safeParse(incomplete).success).toBe(false);
  });

  test.each([
    [{ title: "  a  " }, "title"],
    [{ officialUrl: "javascript:alert(1)" }, "officialUrl"],
    [{ provinceCode: "99" }, "provinceCode"],
    [{ registrationOpensAt: parseIndonesianDate("31 Oktober 2026", "start") }, "registrationClosesAt"],
    [{ startsAt: parseIndonesianDate("2 Mei 2026"), endsAt: parseIndonesianDate("1 Mei 2026") }, "endsAt"],
    [{ feeType: "paid", feeMin: 100_000, feeMax: 50_000 }, "feeMax"],
    [{ feeType: "free", feeMin: 50_000 }, "feeType"],
    [{ teamMin: 5, teamMax: 3 }, "teamMax"],
    [{ participation: "individual", teamMax: 3 }, "participation"],
    [{ openToStudents: false }, "openToStudents"],
    [{ kontakPanitia: "0812" }, ""],
  ])("menolak %j", (change, path) => expect(issues(change)).toEqual([path]));
});

test.each([
  [true, [], "eligible"],
  [null, ["s1"], "eligible"],
  [null, [], "review"],
  [false, [], "ineligible"],
] as const)("studentEligibility(%s, %j)", (openToStudents, levels, expected) => {
  expect(studentEligibility({ openToStudents, educationLevels: [...levels] })).toBe(expected);
});
