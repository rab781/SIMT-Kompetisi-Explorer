import { getTableColumns, getTableName } from "drizzle-orm";
import { expect, test } from "vitest";
import { schema } from "../src";
import { sql } from "./setup";

test.each(Object.values(schema).map((table) => [getTableName(table), table] as const))("skema Drizzle %s sama dengan database", async (name, table) => {
  const rows = await sql`
    select a.attname as name, format_type(a.atttypid, a.atttypmod) as type, a.attnotnull as required,
      (a.atthasdef or a.attidentity <> '') as filled
    from pg_attribute a where a.attrelid = ${`public.${name}`}::regclass and a.attnum > 0 and not a.attisdropped`;
  const actual = new Map(rows.map((row) => [row.name, row]));
  const columns = Object.values(getTableColumns(table));
  for (const column of columns) {
    expect({ name: column.name, type: column.getSQLType(), required: column.notNull, filled: column.hasDefault || Boolean(column.generatedIdentity) })
      .toEqual({ ...actual.get(column.name) });
  }
  // Kolom wajib tanpa nilai bawaan harus dikenal Drizzle, agar insert tidak gagal saat berjalan.
  const known = new Set(columns.map((column) => column.name));
  const needed = rows.filter((row) => row.required && !row.filled && !known.has(row.name)).map((row) => row.name);
  expect(needed).toEqual(name === "sources" ? ["base_url"] : []);
});
