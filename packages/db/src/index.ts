import type { ExtractTablesWithRelations } from "drizzle-orm";
import type { PgDatabase } from "drizzle-orm/pg-core";
import { drizzle, type PostgresJsQueryResultHKT } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export * as schema from "./schema";
/** Koneksi biasa maupun transaksi. */
export type Database = PgDatabase<PostgresJsQueryResultHKT, typeof schema, ExtractTablesWithRelations<typeof schema>>;

/** Satu koneksi saja, karena kunci per sumber melekat pada koneksi. Pakai alamat langsung atau session pooler. */
export function connect(url: string): { db: Database; close(): Promise<void> } {
  const client = postgres(url, { max: 1, onnotice: () => {}, connect_timeout: 15 });
  return { db: drizzle(client, { schema }), close: () => client.end({ timeout: 5 }) };
}
