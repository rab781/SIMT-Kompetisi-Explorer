import { createHash } from "node:crypto";
import { schema, type Database } from "@portal-lomba/db";
import { decideMatch, deriveEditionYear, lombaSlug, normalizeUrl, uniqueSlug, type LombaDraft } from "@portal-lomba/domain";
import { and, eq, getTableColumns, inArray, like, sql } from "drizzle-orm";

const { lomba, lombaSources, reviewItems } = schema;
const columns = getTableColumns(lomba);
type Column = keyof typeof columns;
type Values = Partial<typeof lomba.$inferInsert>;

export const NO_CHANGES = { created: 0, unsure: 0, merged: 0, updated: 0, unchanged: 0, expired: 0 };
export type Changes = typeof NO_CHANGES;

/**
 * Kolom yang harus konsisten satu sama lain diperbarui bersama. Contoh: biaya "gratis" yang baru
 * tidak boleh bercampur dengan nominal lama.
 */
function groupsOf(draft: LombaDraft): { values: Values; locks?: string[] }[] {
  const closesAt = draft.registrationClosesAt;
  return [
    { values: { title: draft.title, editionYear: deriveEditionYear(draft.title, closesAt?.at ?? null) } },
    { values: { organizerName: draft.organizerName }, locks: ["organizer_id"] },
    { values: { officialUrl: draft.officialUrl, officialUrlKey: draft.officialUrl && normalizeUrl(draft.officialUrl) } },
    { values: { summary: draft.summary } },
    {
      values: {
        registrationOpensAt: draft.registrationOpensAt?.at ?? null, registrationClosesAt: closesAt?.at ?? null,
        deadlineTimeKnown: closesAt?.timeKnown ?? false,
      },
    },
    { values: { startsAt: draft.startsAt?.at ?? null, endsAt: draft.endsAt?.at ?? null } },
    { values: { openToStudents: draft.openToStudents, educationLevels: draft.educationLevels } },
    { values: { fields: draft.fields } },
    { values: { feeType: draft.feeType, feeMin: draft.feeMin, feeMax: draft.feeMax } },
    { values: { format: draft.format } },
    { values: { provinceCode: draft.provinceCode } },
    { values: { participation: draft.participation, teamMin: draft.teamMin, teamMax: draft.teamMax } },
  ];
}

const isKnown = (value: unknown) => value !== null && value !== false && !(Array.isArray(value) && value.length === 0);

/** Nilai yang boleh ditimpa: diketahui sumber, dan tidak satu pun kolom di kelompoknya pernah dikoreksi admin. */
function changesFor(draft: LombaDraft, lockedFields: readonly string[]): Values {
  const allowed = groupsOf(draft).filter(({ values, locks = [] }) => {
    const names = [...Object.keys(values).map((key) => columns[key as Column].name), ...locks];
    return Object.values(values).some(isKnown) && !names.some((name) => lockedFields.includes(name));
  });
  return Object.assign({}, ...allowed.map((group) => group.values));
}

const hashOf = (draft: LombaDraft) => createHash("sha256").update(JSON.stringify(draft)).digest("hex");

/** Menyimpan semua data dari satu sumber. Harus dipanggil di dalam transaksi. */
export async function saveDrafts(tx: Database, sourceId: string, drafts: readonly LombaDraft[], now: Date): Promise<Changes> {
  const changes = { ...NO_CHANGES };
  const known = new Map(
    (await tx.select().from(lombaSources).where(and(
      eq(lombaSources.sourceId, sourceId), inArray(lombaSources.externalId, drafts.map((draft) => draft.externalId)),
    ))).map((row) => [row.externalId, row]),
  );

  for (const draft of drafts) {
    const contentHash = hashOf(draft);
    const seen = known.get(draft.externalId);
    if (seen) {
      const [target] = await tx.select({ lockedFields: lomba.lockedFields }).from(lomba).where(eq(lomba.id, seen.lombaId)).for("update");
      // Isi lomba mengikuti sumber pertamanya. Sumber lain, termasuk yang digabung belakangan, hanya dicatat.
      const [primary] = await tx.select({ id: lombaSources.id }).from(lombaSources).where(eq(lombaSources.lombaId, seen.lombaId))
        .orderBy(lombaSources.firstSeenAt, lombaSources.id).limit(1);
      const isPrimary = primary!.id === seen.id;
      const changed = isPrimary && seen.contentHash !== contentHash;
      if (isPrimary) {
        await tx.update(lomba).set({ ...(changed && changesFor(draft, target!.lockedFields)), lastVerifiedAt: now }).where(eq(lomba.id, seen.lombaId));
      }
      await tx.update(lombaSources).set({ sourceUrl: draft.sourceUrl, contentHash, lastSeenAt: now }).where(eq(lombaSources.id, seen.id));
      changes[changed ? "updated" : "unchanged"]++;
      continue;
    }
    if (draft.registrationClosesAt && draft.registrationClosesAt.at < now) {
      changes.expired++;
      continue;
    }

    const values: Values = Object.assign({}, ...groupsOf(draft).map((group) => group.values));
    // Penyaringan kasar di database; keputusannya memakai aturan domain yang sama dengan halaman admin.
    const candidates = await tx
      .select({
        id: lomba.id, title: lomba.title, officialUrl: lomba.officialUrl, editionYear: lomba.editionYear,
        registrationClosesAt: lomba.registrationClosesAt,
      })
      .from(lomba)
      .where(sql`${lomba.mergedInto} is null and (${lomba.officialUrlKey} = ${values.officialUrlKey ?? null}
        or extensions.similarity(${lomba.title}, ${draft.title}) >= 0.5)`);
    const decision = decideMatch(
      { title: draft.title, officialUrl: draft.officialUrl, editionYear: values.editionYear ?? null, registrationClosesAt: values.registrationClosesAt ?? null },
      candidates,
    );

    let lombaId: string;
    if (decision.action === "merge") {
      lombaId = decision.lombaId;
      changes.merged++;
    } else {
      const base = lombaSlug(draft.title, values.editionYear ?? null);
      const taken = await tx.select({ slug: lomba.slug }).from(lomba).where(like(lomba.slug, `${base}%`));
      const slug = uniqueSlug(base, new Set(taken.map((row) => row.slug)));
      const [created] = await tx.insert(lomba)
        .values({ ...values, title: draft.title, slug, publicationStatus: "pending", lastVerifiedAt: now })
        .returning({ id: lomba.id });
      lombaId = created!.id;
      const unsure = decision.action === "review";
      await tx.insert(reviewItems).values({
        kind: unsure ? "possible_duplicate" : "new_lomba", lombaId, sourceId, createdAt: now,
        payload: { sourceUrl: draft.sourceUrl, deadlineText: draft.registrationClosesAt?.raw ?? null },
      });
      changes[unsure ? "unsure" : "created"]++;
    }
    await tx.insert(lombaSources).values({
      lombaId, sourceId, externalId: draft.externalId, sourceUrl: draft.sourceUrl, contentHash, firstSeenAt: now, lastSeenAt: now,
    });
  }
  return changes;
}
