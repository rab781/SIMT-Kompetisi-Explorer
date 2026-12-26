import { expect, test } from "vitest";
import { as, errorCode, inRollback, sql, type Actor, type Tx } from "./setup";

const DENIED = "42501";
const TABLES = [
  "admins", "audit_logs", "lomba", "lomba_sources", "organizers",
  "review_items", "scrape_runs", "sources", "submissions",
] as const;
type Table = (typeof TABLES)[number];

/** Satu lomba terbit dan satu tertunda, masing-masing dengan penyelenggara dan asal data. */
async function seed(tx: Tx) {
  const ids = { admin: crypto.randomUUID(), user: crypto.randomUUID() };
  await tx`insert into auth.users (id, email) values (${ids.admin}, 'admin@test.local'), (${ids.user}, 'user@test.local')`;
  await tx`insert into admins (user_id) values (${ids.admin})`;
  await tx`insert into sources (id, name, base_url, mode) values ('uji', 'Sumber Uji', 'https://uji.test', 'manual')`;
  for (const status of ["published", "pending"]) {
    const [org] = await tx`insert into organizers (name) values (${`Panitia ${status}`}) returning id`;
    const [lomba] = await tx`
      insert into lomba (slug, title, organizer_id, open_to_students, publication_status)
      values (${status}, ${`Lomba ${status}`}, ${org!.id}, true, ${status}) returning id`;
    await tx`insert into lomba_sources (lomba_id, source_id, external_id, source_url, content_hash)
      values (${lomba!.id}, 'uji', ${status}, 'https://uji.test/1', 'x')`;
  }
  await tx`insert into scrape_runs (source_id) values ('uji')`;
  const [submission] = await tx`
    insert into submissions (kind, payload, contact_email) values ('new', '{}', 'panitia@test.local') returning id`;
  await tx`insert into review_items (kind, submission_id) values ('submission', ${submission!.id})`;
  await tx`insert into audit_logs (actor_id, action, entity, entity_id) values (${ids.admin}, 'approve', 'lomba', '1')`;
  return {
    anon: { role: "anon" } as Actor,
    user: { role: "authenticated", id: ids.user } as Actor,
    admin: { role: "authenticated", id: ids.admin } as Actor,
    server: { role: "service_role" } as Actor,
    ids,
  };
}

/** Jumlah baris uji yang terbaca, atau "ditolak" bila peran tidak punya hak. */
async function readable(tx: Tx, actor: Actor): Promise<Record<Table, number | "ditolak">> {
  const result = {} as Record<Table, number | "ditolak">;
  await as(tx, actor, async (t) => {
    for (const table of TABLES) {
      let count = 0;
      const code = await errorCode(t, async (sp) => {
        const [row] = await sp`select count(*)::int as n from ${sp(table)}`;
        count = row!.n;
      });
      expect([null, DENIED]).toContain(code);
      result[table] = code ? "ditolak" : count;
    }
  });
  return result;
}

test("matriks baca: publik hanya melihat lomba terbit, admin melihat semuanya", () =>
  inRollback(async (tx) => {
    // Test menghitung baris, jadi isi database lokal dikosongkan di dalam transaksi ini.
    await tx`truncate ${tx(TABLES as unknown as string[])} cascade`;
    const actors = await seed(tx);
    const publicRows = { lomba: 1, organizers: 1, lomba_sources: 1, sources: 1 };
    const denied = "ditolak";
    expect(await readable(tx, actors.anon)).toEqual({
      ...publicRows, admins: denied, audit_logs: denied, review_items: denied, scrape_runs: denied, submissions: denied,
    });
    expect(await readable(tx, actors.user)).toEqual({
      ...publicRows, admins: 0, audit_logs: 0, review_items: 0, scrape_runs: 0, submissions: 0,
    });
    const all = {
      lomba: 2, organizers: 2, lomba_sources: 2, sources: 1,
      admins: 1, audit_logs: 1, review_items: 1, scrape_runs: 1, submissions: 1,
    };
    expect(await readable(tx, actors.admin)).toEqual(all);
    expect(await readable(tx, actors.server)).toEqual(all);
  }));

test("hanya admin dan server yang dapat menerbitkan lomba", () =>
  inRollback(async (tx) => {
    const actors = await seed(tx);
    const publish = async (actor: Actor) => {
      let changed = 0;
      const code = await as(tx, actor, (t) =>
        errorCode(t, async (sp) => {
          changed = (await sp`update lomba set publication_status = 'published' where slug = 'pending'`).count;
        }),
      );
      await tx`update lomba set publication_status = 'pending' where slug = 'pending'`;
      return code ?? changed;
    };
    expect(await publish(actors.anon)).toBe(DENIED);
    expect(await publish(actors.user)).toBe(0);
    expect(await publish(actors.admin)).toBe(1);
    expect(await publish(actors.server)).toBe(1);
  }));

test("pengguna biasa tidak dapat menambah lomba, kiriman, atau menjadikan dirinya admin", () =>
  inRollback(async (tx) => {
    const { anon, user, admin, ids } = await seed(tx);
    for (const actor of [anon, user]) {
      await as(tx, actor, async (t) => {
        expect(await errorCode(t, (s) => s`insert into lomba (slug, title) values ('baru', 'Lomba Baru')`)).toBe(DENIED);
        expect(await errorCode(t, (s) => s`insert into submissions (kind, payload) values ('new', '{}')`)).toBe(DENIED);
        expect(await errorCode(t, (s) => s`insert into admins (user_id) values (${ids.user})`)).toBe(DENIED);
        expect(await errorCode(t, (s) => s`truncate lomba cascade`)).toBe(DENIED);
      });
    }
    await as(tx, admin, async (t) => {
      expect(await errorCode(t, (s) => s`insert into admins (user_id) values (${ids.user})`)).toBe(DENIED);
    });
  }));

test("audit log tidak dapat diubah atau dipalsukan", () =>
  inRollback(async (tx) => {
    const { admin, user, server, ids } = await seed(tx);
    const log = (actorId: string) => (s: Tx) =>
      s`insert into audit_logs (actor_id, action, entity, entity_id) values (${actorId}, 'a', 'lomba', '1')`;
    await as(tx, admin, async (t) => {
      expect(await errorCode(t, log(ids.admin))).toBeNull();
      expect(await errorCode(t, log(ids.user))).toBe(DENIED);
    });
    await as(tx, user, async (t) => expect(await errorCode(t, log(ids.user))).toBe(DENIED));
    for (const actor of [admin, server]) {
      await as(tx, actor, async (t) => {
        expect(await errorCode(t, (s) => s`update audit_logs set action = 'b'`)).toBe(DENIED);
        expect(await errorCode(t, (s) => s`delete from audit_logs`)).toBe(DENIED);
      });
    }
  }));

test("admin tidak dapat mencatat keputusan atas nama orang lain", () =>
  inRollback(async (tx) => {
    const { admin, ids } = await seed(tx);
    const decide = (id: string) => (s: Tx) =>
      s`update review_items set status = 'approved', decided_at = now(), decided_by = ${id} where status = 'open'`;
    await as(tx, admin, async (t) => {
      expect(await errorCode(t, decide(ids.user))).toBe(DENIED);
      expect(await errorCode(t, decide(ids.admin))).toBeNull();
    });
  }));

test("semua tabel publik memakai RLS dan tercakup matriks di atas", async () => {
  const rows = await sql`
    select relname, relrowsecurity from pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') order by relname`;
  expect(rows.map((row) => row.relname)).toEqual([...TABLES]);
  expect(rows.every((row) => row.relrowsecurity)).toBe(true);
});
