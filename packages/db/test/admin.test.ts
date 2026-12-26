import { expect, test } from "vitest";
import { as, errorCode, inRollback, sql, type Actor, type Tx } from "./setup";

const DENIED = "42501";
const server = { role: "service_role" } as const;

async function people(tx: Tx) {
  const [admin, user] = [crypto.randomUUID(), crypto.randomUUID()];
  await tx`insert into auth.users (id, email) values (${admin}, 'admin@test.local'), (${user}, 'user@test.local')`;
  await tx`insert into admins (user_id, name) values (${admin}, 'Penguji')`;
  return { admin: { role: "authenticated", id: admin } as const, user: { role: "authenticated", id: user } as const };
}
const addLomba = async (tx: Tx, slug: string, values: object = {}) =>
  (await tx`insert into lomba ${tx({ slug, title: `Zxq ${slug}`, publication_status: "published", open_to_students: true, ...values })} returning id`)[0]!.id as string;

const submit = (tx: Tx, kind: string, payload: object, ip = "ip-uji") =>
  as(tx, server, async (t) => {
    const [row] = await t`select create_submission(${kind}, ${t.json(payload as never)}, 'panitia@test.local', ${ip}) as reference`;
    const [review] = await t`select r.id, r.lomba_id from review_items r join submissions s on s.id = r.submission_id where s.reference = ${row!.reference}`;
    return { reference: row!.reference as string, reviewId: review!.id as string, lombaId: review!.lomba_id as string | null };
  });

const draft = {
  slug: "uji-baru", title: "Zxq Lomba Baru", organizer_name: "Himpunan Uji", official_url: "https://uji.test/a", official_url_key: "uji.test/a",
  deadline_time_known: false, open_to_students: true, education_levels: ["s1"], fields: ["data"], publication_status: "published",
};
const save = (tx: Tx, actor: Actor, args: { lomba?: object; id?: string; reviewId?: string; newOrganizer?: boolean }) =>
  as(tx, actor, async (t) => (await t`select admin_save_lomba(${t.json({ ...draft, ...args.lomba } as never)}, ${args.id ?? null},
    ${args.reviewId ?? null}, ${args.newOrganizer ?? false}, 'https://himpunan.test') as id`)[0]!.id as string);

test("fungsi tulis tertutup bagi peran yang tidak berhak", () =>
  inRollback(async (tx) => {
    const { user, admin } = await people(tx);
    const id = await addLomba(tx, "uji-a");
    const calls: ((t: Tx) => Promise<unknown>)[] = [
      (t) => t`select admin_save_lomba(${t.json(draft)})`,
      (t) => t`select admin_resolve_review(${id}, true)`,
      (t) => t`select admin_attach_submission(${id}, ${id})`,
      (t) => t`select admin_merge_lomba(${id}, ${id})`,
    ];
    for (const actor of [{ role: "anon" } as const, user]) {
      for (const call of calls) expect(await as(tx, actor, (t) => errorCode(t, call))).toBe(DENIED);
    }
    for (const actor of [{ role: "anon" } as const, user, admin]) {
      expect(await as(tx, actor, (t) => errorCode(t, (s) => s`select create_submission('new', '{}', 'a@b.c', 'x')`))).toBe(DENIED);
      expect(await as(tx, actor, (t) => errorCode(t, (s) => s`select * from private.submission_attempts`))).toBe(DENIED);
    }
  }));

test("kiriman masuk tinjauan, tidak terbit, dan dibatasi 10 per jam per IP", () =>
  inRollback(async (tx) => {
    const { reference, reviewId } = await submit(tx, "new", { title: "Uji" });
    expect(reference).toMatch(/^L-[0-9A-F]{10}$/);
    expect(reviewId).toBeTruthy();
    for (let n = 1; n < 10; n++) await submit(tx, "new", {});
    const send = (ip: string) => as(tx, server, (t) => errorCode(t, (s) => s`select create_submission('new', '{}', 'a@b.c', ${ip})`));
    expect(await send("ip-uji")).toBe("PT429");
    expect(await send("ip-lain")).toBeNull();
    await tx`update private.submission_attempts set created_at = now() - interval '61 minutes'`;
    expect(await send("ip-uji")).toBeNull();
  }));

test("koreksi hanya untuk lomba terbit", () =>
  inRollback(async (tx) => {
    const id = await addLomba(tx, "uji-terbit");
    await addLomba(tx, "uji-tertunda", { publication_status: "pending" });
    expect((await submit(tx, "correction", { lombaSlug: "uji-terbit" })).lombaId).toBe(id);
    const code = await as(tx, server, (t) => errorCode(t, (s) => s`select create_submission('removal', '{"lombaSlug":"uji-tertunda"}', 'a@b.c', 'x')`));
    expect(code).toBe("PT404");
  }));

test("menyetujui kiriman menerbitkan lomba, mencatat sumber, dan hanya sekali", () =>
  inRollback(async (tx) => {
    const { admin } = await people(tx);
    const { reference, reviewId } = await submit(tx, "new", { title: "Uji", officialUrl: "https://uji.test/a" });
    const id = await save(tx, admin, { reviewId, newOrganizer: true });
    const [row] = await tx`select l.publication_status, o.name, o.website, s.source_id, s.external_id, sub.status, r.decided_by
      from lomba l join organizers o on o.id = l.organizer_id join lomba_sources s on s.lomba_id = l.id
      join submissions sub on sub.reference = s.external_id join review_items r on r.submission_id = sub.id where l.id = ${id}`;
    expect(row).toEqual({
      publication_status: "published", name: "Himpunan Uji", website: "https://himpunan.test",
      source_id: "kiriman", external_id: reference, status: "accepted", decided_by: admin.id,
    });
    const again = await as(tx, admin, (t) => errorCode(t, (s) =>
      s`select admin_save_lomba(${s.json({ ...draft, slug: "uji-kedua" })}, null, ${reviewId})`));
    expect(again).toBe("PT409");
    expect(await tx`select 1 from lomba where slug = 'uji-kedua'`).toHaveLength(0);
  }));

test("suntingan admin mengunci nilai yang berubah, scraper tidak, dan slug tetap", () =>
  inRollback(async (tx) => {
    const { admin } = await people(tx);
    const id = await save(tx, admin, {});
    await tx`update lomba set summary = 'dari sumber' where id = ${id}`;
    const locked = async () => (await tx`select locked_fields, slug from lomba where id = ${id}`)[0]!;
    expect((await locked()).locked_fields).toEqual([]);
    await save(tx, admin, { id, lomba: { summary: "dari sumber", slug: "uji-lain", title: "Zxq Judul Benar" } });
    expect(await locked()).toEqual({ locked_fields: ["title"], slug: "uji-baru" });
    await save(tx, admin, { id, lomba: { summary: "dari sumber", title: "Zxq Judul Benar", fee_type: "free" } });
    expect((await locked()).locked_fields).toEqual(["fee_type", "title"]);
  }));

test("penghapusan mengarsipkan lomba; penolakan tidak mengubahnya", () =>
  inRollback(async (tx) => {
    const { admin } = await people(tx);
    const id = await addLomba(tx, "uji-a");
    const status = async () => (await tx`select publication_status from lomba where id = ${id}`)[0]!.publication_status;
    const decide = async (approve: boolean) => {
      const { reviewId } = await submit(tx, "removal", { lombaSlug: "uji-a" });
      await as(tx, admin, (t) => t`select admin_resolve_review(${reviewId}, ${approve}, true)`);
    };
    await decide(false);
    expect(await status()).toBe("published");
    await decide(true);
    expect(await status()).toBe("archived");
  }));

test("penggabungan menyimpan semua sumber dan mengalihkan alamat lama, termasuk yang berantai", () =>
  inRollback(async (tx) => {
    const { admin } = await people(tx);
    const [a, b, c] = [await addLomba(tx, "uji-a"), await addLomba(tx, "uji-b"), await addLomba(tx, "uji-c")];
    for (const id of [a, b, c]) {
      await tx`insert into lomba_sources (lomba_id, source_id, external_id, source_url, content_hash) values (${id}, 'laman-resmi', ${id}, 'https://uji.test', '')`;
    }
    const { reviewId } = await submit(tx, "correction", { lombaSlug: "uji-a" });
    const merge = (from: string, into: string) => as(tx, admin, (t) => errorCode(t, (s) => s`select admin_merge_lomba(${from}, ${into})`));
    expect(await merge(a, b)).toBeNull();
    expect(await merge(b, c)).toBeNull();
    expect(await merge(a, c)).toBe("PT409");
    expect(await merge(c, c)).toBe("PT409");
    expect(await tx`select 1 from lomba_sources where lomba_id = ${c}`).toHaveLength(3);
    expect((await tx`select lomba_id from review_items where id = ${reviewId}`)[0]!.lomba_id).toBe(c);
    const slugs = await as(tx, { role: "anon" }, (t) => t`select merged_lomba_slug('uji-a') as a, merged_lomba_slug('uji-b') as b, merged_lomba_slug('uji-c') as c`);
    expect(slugs[0]).toEqual({ a: "uji-c", b: "uji-c", c: null });
  }));

test("kiriman duplikat menjadi sumber tambahan lomba yang ada", () =>
  inRollback(async (tx) => {
    const { admin } = await people(tx);
    const id = await addLomba(tx, "uji-a");
    const { reference, reviewId } = await submit(tx, "new", { officialUrl: "https://uji.test/a" });
    await as(tx, admin, (t) => t`select admin_attach_submission(${reviewId}, ${id})`);
    expect(await tx`select external_id, source_url from lomba_sources where lomba_id = ${id}`)
      .toEqual([{ external_id: reference, source_url: "https://uji.test/a" }]);
    const correction = await submit(tx, "correction", { lombaSlug: "uji-a" });
    expect(await as(tx, admin, (t) => errorCode(t, (s) => s`select admin_attach_submission(${correction.reviewId}, ${id})`))).toBe("PT409");
  }));

test("setiap perubahan admin tercatat tanpa email kontak", () =>
  inRollback(async (tx) => {
    const { admin } = await people(tx);
    const { reviewId } = await submit(tx, "new", { title: "Uji" });
    const id = await save(tx, admin, { reviewId });
    await save(tx, admin, { id, lomba: { title: "Zxq Judul Benar" } });
    const logs = await tx`select action, entity, before ->> 'title' as before, after ->> 'title' as after from audit_logs where actor_id = ${admin.id} order by id`;
    expect(logs).toContainEqual({ action: "update", entity: "lomba", before: "Zxq Lomba Baru", after: "Zxq Judul Benar" });
    expect(logs.map((log) => `${log.action} ${log.entity}`)).toEqual(
      ["insert lomba", "update review_items", "insert lomba_sources", "update lomba"]);
    expect(await tx`select 1 from audit_logs where actor_id = ${admin.id} and (before::text || after::text) like '%panitia@test.local%'`).toHaveLength(0);
  }));

test("email kontak dan pesan dihapus 90 hari setelah kiriman diputuskan", () =>
  inRollback(async (tx) => {
    const add = async (resolvedDaysAgo: number | null) =>
      (await tx`insert into submissions (kind, payload, contact_email, status, created_at, resolved_at) values ('correction', '{"message":"pesan","lombaSlug":"x"}', 'a@b.c',
        ${resolvedDaysAgo === null ? "pending" : "accepted"}, now() - interval '200 days',
        ${resolvedDaysAgo === null ? null : new Date(Date.now() - resolvedDaysAgo * 86_400_000)}) returning id`)[0]!.id as string;
    const ids = [await add(91), await add(89), await add(null)];
    await tx`select private.purge_contact_data()`;
    const rows = await tx`select id, contact_email, payload from submissions where id in ${tx(ids)}`;
    expect(ids.map((id) => rows.find((row) => row.id === id)!.contact_email)).toEqual([null, "a@b.c", "a@b.c"]);
    const kept = { message: "pesan", lombaSlug: "x" };
    expect(ids.map((id) => rows.find((row) => row.id === id)!.payload)).toEqual([{ lombaSlug: "x" }, kept, kept]);
    const jobs = await sql`select active from cron.job where jobname = 'hapus-data-kontak'`;
    expect(jobs).toEqual([{ active: true }]);
  }));
