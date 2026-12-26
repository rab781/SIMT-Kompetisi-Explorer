import { expect, test } from "vitest";
import { eventJsonLd } from "./event-json-ld";
import type { LombaDetail } from "./queries";

const lomba: LombaDetail = {
  id: "1", slug: "uji", title: "Uji", summary: null, organizerId: null, organizerName: null, officialUrl: null,
  registrationOpensAt: null, registrationClosesAt: null, deadlineTimeKnown: false, startsAt: null, endsAt: null,
  educationLevels: [], fields: [], feeType: null, feeMin: null, feeMax: null, format: null, provinceCode: null,
  participation: null, teamMin: null, teamMax: null, lastVerifiedAt: new Date(0), sources: [],
};
const read = (change: Partial<LombaDetail>) => JSON.parse(eventJsonLd({ ...lomba, ...change }, "https://uji.test/lomba/uji"));

test("nilai yang belum diketahui tidak ditulis", () => {
  expect(read({})).toEqual({
    "@context": "https://schema.org", "@type": "Event", name: "Uji", url: "https://uji.test/lomba/uji",
  });
});

test("lomba daring dan luring memuat kedua lokasi", () => {
  const event = read({ format: "hybrid", provinceCode: "35", feeType: "free", startsAt: new Date("2027-02-01T00:00:00Z") });
  expect(event.eventAttendanceMode).toBe("https://schema.org/MixedEventAttendanceMode");
  expect(event.location.map((item: { "@type": string }) => item["@type"])).toEqual(["Place", "VirtualLocation"]);
  expect(event).toMatchObject({ isAccessibleForFree: true, startDate: "2027-02-01T00:00:00.000Z" });
});

test("judul tidak dapat menutup elemen script", () => {
  const title = "</script><script>alert(1)</script>";
  expect(eventJsonLd({ ...lomba, title }, "https://uji.test")).not.toContain("<");
  expect(read({ title }).name).toBe(title);
});
