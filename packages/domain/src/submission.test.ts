import { describe, expect, test } from "vitest";
import { lombaEditSchema, submissionSchema, type SubmissionInput } from "./submission";

const lomba = {
  kind: "new",
  contactEmail: " panitia@contoh.id ",
  title: "Lomba Esai 2026",
  organizerName: "Himpunan Contoh",
  officialUrl: "https://contoh.id/esai",
  summary: null,
  registrationOpensAt: "2026-10-01",
  registrationClosesAt: "2026-10-30",
  startsAt: null,
  endsAt: null,
  openToStudents: true,
  educationLevels: ["s1"],
  fields: ["karya-tulis"],
  feeType: "free",
  feeMin: null,
  feeMax: null,
  format: "online",
  provinceCode: null,
  participation: "team",
  teamMin: 2,
  teamMax: 3,
} satisfies SubmissionInput;
const paths = (input: object) => submissionSchema.safeParse(input).error?.issues.map((issue) => issue.path[0]) ?? [];

describe("kiriman lomba baru", () => {
  test("tanggal formulir dibaca sebagai awal dan akhir hari WIB", () => {
    const result = submissionSchema.parse(lomba);
    expect(result).toMatchObject({
      contactEmail: "panitia@contoh.id",
      registrationOpensAt: { at: new Date("2026-09-30T17:00:00Z"), timeKnown: false },
      registrationClosesAt: { at: new Date("2026-10-30T16:59:59Z"), timeKnown: false },
    });
  });

  test("jam yang diisi dipertahankan", () => {
    expect(submissionSchema.parse({ ...lomba, registrationClosesAt: "2026-10-30T15:00" })).toMatchObject({
      registrationClosesAt: { at: new Date("2026-10-30T08:00:00Z"), timeKnown: true },
    });
  });

  test.each([
    [{ openToStudents: false }, "openToStudents"],
    [{ educationLevels: [] }, "educationLevels"],
    [{ fields: [] }, "fields"],
    [{ registrationClosesAt: "" }, "registrationClosesAt"],
    [{ registrationClosesAt: "30 Oktober 2026" }, "registrationClosesAt"],
    [{ registrationClosesAt: "2026-09-01" }, "registrationClosesAt"],
    [{ contactEmail: "bukan-email" }, "contactEmail"],
    [{ officialUrl: "contoh.id" }, "officialUrl"],
    [{ status: "published" }, undefined],
  ])("menolak %j", (change, path) => expect(paths({ ...lomba, ...change })).toEqual([path]));
});

test("koreksi dan penghapusan memerlukan lomba, kontak, dan penjelasan", () => {
  const request = { lombaSlug: "lomba-esai-2026", contactEmail: "a@contoh.id", message: "Tenggat diperpanjang." };
  expect(paths({ kind: "correction", ...request, evidenceUrl: null })).toEqual([]);
  expect(paths({ kind: "removal", ...request })).toEqual([]);
  expect(paths({ kind: "removal", ...request, message: "hapus" })).toEqual(["message"]);
  expect(paths({ kind: "removal", ...request, lombaSlug: "../admin" })).toEqual(["lombaSlug"]);
  expect(paths({ kind: "lain", ...request })).toEqual(["kind"]);
});

test("admin boleh mengosongkan nilai, tetapi tidak menerbitkan lomba yang belum jelas untuk mahasiswa", () => {
  const { kind: _kind, contactEmail: _email, ...facts } = lomba;
  const edit = { ...facts, registrationClosesAt: null, organizerName: null, officialUrl: null, openToStudents: null, educationLevels: [] };
  const issues = (publicationStatus: string) =>
    lombaEditSchema.safeParse({ ...edit, publicationStatus }).error?.issues.map((issue) => issue.path[0]) ?? [];
  expect(issues("pending")).toEqual([]);
  expect(issues("published")).toEqual(["openToStudents"]);
});
