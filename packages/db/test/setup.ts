import postgres from "postgres";
import { afterAll } from "vitest";

const url = process.env.TEST_DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error("Test database hanya boleh berjalan pada database lokal.");
}

export const sql = postgres(url, { max: 4, onnotice: () => {}, connect_timeout: 10 });
afterAll(() => sql.end());

export type Tx = postgres.TransactionSql;
export type Actor = { role: "anon" } | { role: "authenticated"; id: string } | { role: "service_role" };

class Rollback extends Error {}

/** Menjalankan isi test dalam transaksi yang selalu dibatalkan. */
export async function inRollback(run: (tx: Tx) => Promise<void>): Promise<void> {
  await sql
    .begin(async (tx) => {
      await run(tx);
      throw new Rollback();
    })
    .catch((error: unknown) => {
      if (!(error instanceof Rollback)) throw error;
    });
}

/** Menjalankan query sebagai peran tertentu, seperti yang dilakukan API Supabase. */
export async function as<T>(tx: Tx, actor: Actor, run: (tx: Tx) => Promise<T>): Promise<T> {
  const claims = JSON.stringify({ role: actor.role, sub: "id" in actor ? actor.id : undefined });
  await tx`select set_config('request.jwt.claims', ${claims}, true), set_config('role', ${actor.role}, true)`;
  try {
    return await run(tx);
  } finally {
    await tx`select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true)`;
  }
}

/** Kode galat PostgreSQL dari query yang harus gagal, atau null bila query berhasil. */
export async function errorCode(tx: Tx, run: (tx: Tx) => Promise<unknown>): Promise<string | null> {
  try {
    await tx.savepoint(async (sp) => {
      await run(sp);
    });
    return null;
  } catch (error) {
    if (error instanceof postgres.PostgresError) return error.code;
    throw error;
  }
}
