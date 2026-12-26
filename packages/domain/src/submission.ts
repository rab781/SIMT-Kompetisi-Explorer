import { z } from "zod";
import { parseIndonesianDate, type DayBoundary } from "./dates";
import { checkFacts, httpUrl, lombaFactsShape, studentEligibility, text, uniqueList } from "./lomba";
import { EDUCATION_LEVELS, FIELDS, PUBLICATION_STATUSES } from "./vocabulary";

const contactEmail = z.string().trim().pipe(z.email("Isi alamat email yang valid").max(254));

/** Nilai dari input date (2026-10-30) atau datetime-local (2026-10-30T23:59), dibaca sebagai WIB. */
const formDate = (boundary: DayBoundary) =>
  z.string().transform((value, ctx) => {
    const isInputValue = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(value);
    const date = isInputValue ? parseIndonesianDate(value, boundary) : null;
    if (date) return date;
    ctx.addIssue({ code: "custom", message: "Isi tanggal yang valid" });
    return z.NEVER;
  });

/** Formulir admin: nilai boleh kosong, tetapi lomba terbit harus jelas menerima mahasiswa. */
export const lombaEditSchema = z
  .strictObject({
    ...lombaFactsShape,
    registrationOpensAt: formDate("start").nullable(),
    registrationClosesAt: formDate("end").nullable(),
    startsAt: formDate("start").nullable(),
    endsAt: formDate("end").nullable(),
    publicationStatus: z.enum(PUBLICATION_STATUSES),
  })
  .superRefine((facts, ctx) => {
    checkFacts(facts, ctx);
    if (facts.publicationStatus === "published" && studentEligibility(facts) !== "eligible") {
      ctx.addIssue({ code: "custom", path: ["openToStudents"], message: "Lomba terbit harus menerima mahasiswa" });
    }
  });
export type LombaEdit = z.output<typeof lombaEditSchema>;

const newLomba = z.strictObject({
  ...lombaFactsShape,
  kind: z.literal("new"),
  contactEmail,
  // Penyelenggara mengetahui data ini, jadi kiriman mewajibkannya.
  organizerName: text(2, 200),
  officialUrl: httpUrl,
  registrationOpensAt: formDate("start").nullable(),
  registrationClosesAt: formDate("end"),
  startsAt: formDate("start").nullable(),
  endsAt: formDate("end").nullable(),
  openToStudents: z.literal(true, "Portal ini hanya memuat lomba yang menerima mahasiswa"),
  educationLevels: uniqueList(EDUCATION_LEVELS).refine((list) => list.length > 0, "Pilih minimal satu jenjang"),
  fields: uniqueList(FIELDS).refine((list) => list.length > 0, "Pilih minimal satu bidang"),
});

const aboutExisting = {
  lombaSlug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Isi alamat halaman lomba di portal ini").max(100),
  contactEmail,
  message: text(10, 1000),
};

export const submissionSchema = z.discriminatedUnion("kind", [
  newLomba.superRefine(checkFacts),
  z.strictObject({ kind: z.literal("correction"), ...aboutExisting, evidenceUrl: httpUrl.nullable() }),
  z.strictObject({ kind: z.literal("removal"), ...aboutExisting }),
]);
export type Submission = z.output<typeof submissionSchema>;
export type SubmissionInput = z.input<typeof submissionSchema>;
