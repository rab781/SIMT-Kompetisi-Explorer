import { bigint, boolean, integer, jsonb, pgTable, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Hanya tabel yang dipakai scraper. Sumber kebenaran tetap migrasi SQL; kesesuaiannya diuji di test/schema.test.ts.
const time = (name: string) => timestamp(name, { withTimezone: true });

export const lomba = pgTable("lomba", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  editionYear: smallint("edition_year"),
  organizerName: text("organizer_name"),
  officialUrl: text("official_url"),
  officialUrlKey: text("official_url_key"),
  summary: text("summary"),
  registrationOpensAt: time("registration_opens_at"),
  registrationClosesAt: time("registration_closes_at"),
  deadlineTimeKnown: boolean("deadline_time_known").notNull().default(false),
  startsAt: time("starts_at"),
  endsAt: time("ends_at"),
  openToStudents: boolean("open_to_students"),
  educationLevels: text("education_levels").array().notNull().default([]),
  fields: text("fields").array().notNull().default([]),
  feeType: text("fee_type"),
  feeMin: integer("fee_min"),
  feeMax: integer("fee_max"),
  format: text("format"),
  provinceCode: text("province_code"),
  participation: text("participation"),
  teamMin: smallint("team_min"),
  teamMax: smallint("team_max"),
  publicationStatus: text("publication_status").notNull().default("pending"),
  lockedFields: text("locked_fields").array().notNull().default([]),
  mergedInto: uuid("merged_into"),
  lastVerifiedAt: time("last_verified_at").notNull().defaultNow(),
});

export const sources = pgTable("sources", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  mode: text("mode").notNull(),
  status: text("status").notNull().default("paused"),
  robotsCheckedAt: time("robots_checked_at"),
  termsCheckedAt: time("terms_checked_at"),
});

export const lombaSources = pgTable("lomba_sources", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  lombaId: uuid("lomba_id").notNull(),
  sourceId: text("source_id").notNull(),
  externalId: text("external_id").notNull(),
  sourceUrl: text("source_url").notNull(),
  contentHash: text("content_hash").notNull(),
  firstSeenAt: time("first_seen_at").notNull().defaultNow(),
  lastSeenAt: time("last_seen_at").notNull().defaultNow(),
});

export const scrapeRuns = pgTable("scrape_runs", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  sourceId: text("source_id").notNull(),
  startedAt: time("started_at").notNull().defaultNow(),
  finishedAt: time("finished_at"),
  status: text("status", { enum: ["running", "succeeded", "failed", "held"] }).notNull().default("running"),
  found: integer("found").notNull().default(0),
  accepted: integer("accepted").notNull().default(0),
  rejected: integer("rejected").notNull().default(0),
  errorSummary: text("error_summary"),
});

export const reviewItems = pgTable("review_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind", { enum: ["new_lomba", "possible_duplicate", "source_drop", "submission"] }).notNull(),
  lombaId: uuid("lomba_id"),
  sourceId: text("source_id"),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  status: text("status", { enum: ["open", "approved", "rejected"] }).notNull().default("open"),
  decidedAt: time("decided_at"),
  createdAt: time("created_at").notNull().defaultNow(),
});
