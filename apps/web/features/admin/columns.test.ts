import { lombaEditSchema } from "@portal-lomba/domain";
import { expect, test } from "vitest";
import { readLombaForm, toFormValues } from "@/features/lomba/lomba-form";
import type { Lomba } from "@/features/lomba/queries";
import { toColumns } from "./columns";

const previous: Lomba = {
  id: "1", slug: "uji", title: "Lomba Uji 2027", summary: null, organizerId: null, organizerName: null, officialUrl: null,
  registrationOpensAt: new Date("2027-01-01T03:00:00Z"), registrationClosesAt: new Date("2027-01-31T08:30:00Z"),
  deadlineTimeKnown: true, startsAt: new Date("2027-02-10T02:00:00Z"), endsAt: null, educationLevels: ["s1"], fields: ["data"],
  feeType: null, feeMin: null, feeMax: null, format: null, provinceCode: null, participation: null, teamMin: null, teamMax: null,
  lastVerifiedAt: new Date(0),
};

/** Mengisi formulir dari data lama, mengubah sebagian, lalu menyimpannya. */
function save(change: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ ...toFormValues(previous), ...change })) {
    for (const item of [value].flat()) if (typeof item === "string") data.append(key, item);
  }
  const edit = lombaEditSchema.parse({ ...readLombaForm(data), openToStudents: null, publicationStatus: "published" });
  return toColumns(edit, null, previous);
}

test("menyimpan tanpa mengubah apa pun mempertahankan semua waktu", () => {
  expect(save({})).toMatchObject({
    registration_opens_at: previous.registrationOpensAt, registration_closes_at: previous.registrationClosesAt,
    deadline_time_known: true, starts_at: previous.startsAt, edition_year: 2027,
  });
});

test("tanggal baru dan jam yang dikosongkan disimpan sebagai awal atau akhir hari WIB", () => {
  expect(save({ startsAt: "2027-02-11", registrationClosesTime: "" })).toMatchObject({
    starts_at: new Date("2027-02-10T17:00:00Z"),
    registration_closes_at: new Date("2027-01-31T16:59:59Z"), deadline_time_known: false,
  });
});
