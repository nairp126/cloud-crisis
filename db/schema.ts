import {
  pgTable,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const eventStates = [
  "REGISTRATION",
  "LOBBY",
  "MISSION_1",
  "M1_LOCKED",
  "INCIDENT",
  "MISSION_2",
  "M2_LOCKED",
  "FINALS",
  "RESULTS",
  "PAUSED",
  "DEGRADED",
] as const;

export type EventState = (typeof eventStates)[number];

// Event definition
export const events = pgTable("events", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  status: varchar("status", { length: 50 }).notNull().default("active"),
  state: varchar("state", { length: 50 }).notNull().default("REGISTRATION"),
  previousState: varchar("previous_state", { length: 50 }),
  stateStartedAt: timestamp("state_started_at", { withTimezone: true }),
  stateEndsAt: timestamp("state_ends_at", { withTimezone: true }),
  pausedAt: timestamp("paused_at", { withTimezone: true }),
  configJson: jsonb("config_json").notNull().default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Teams
export const teams = pgTable("teams", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id").references(() => events.id).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  code: varchar("code", { length: 20 }).notNull(), // Unique team code (e.g. CRYSIS-742)
  creationMethod: varchar("creation_method", { length: 20 }).notNull().default("self"), // self | admin
  status: varchar("status", { length: 30 }).notNull().default("active"), // active | disqualified | withdrawn
  contactPhone: varchar("contact_phone", { length: 30 }).notNull(),
  rosterLockedAt: timestamp("roster_locked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Participants (1 to 5 members per team)
export const participants = pgTable("participants", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id").references(() => teams.id).notNull(),
  name: varchar("name", { length: 150 }).notNull(),
  sapId: varchar("sap_id", { length: 50 }).notNull(),
  year: varchar("year", { length: 20 }).notNull(),
  batch: varchar("batch", { length: 50 }).notNull(),
  phone: varchar("phone", { length: 30 }),
  isContact: boolean("is_contact").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Team Active Sessions
export const teamSessions = pgTable("team_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id").references(() => teams.id).notNull(),
  sessionTokenHash: varchar("session_token_hash", { length: 255 }).notNull(),
  deviceLabel: varchar("device_label", { length: 255 }),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
  isAuthoritative: boolean("is_authoritative").notNull().default(true),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Mission 1 Work in Progress Drafts
export const m1Drafts = pgTable("m1_drafts", {
  teamId: uuid("team_id").references(() => teams.id).primaryKey(),
  graphJson: jsonb("graph_json").notNull().default(sql`'{"nodes":[],"edges":[]}'::jsonb`),
  revision: integer("revision").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Mission 1 Final Submissions (Idempotent, Server Validated)
export const m1Submissions = pgTable("m1_submissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id").references(() => teams.id).notNull().unique(),
  graphJson: jsonb("graph_json").notNull(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
  baseScore: integer("base_score").notNull().default(0), // 0 - 50
  hintPenalty: integer("hint_penalty").notNull().default(0),
  finalScore: integer("final_score").notNull().default(0),
  traitsJson: jsonb("traits_json").notNull(), // derived traits for M2
  scoringBreakdownJson: jsonb("scoring_breakdown_json").notNull(),
});

// Hints used per team
export const hintUsages = pgTable("hint_usages", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id").references(() => teams.id).notNull(),
  missionKey: varchar("mission_key", { length: 20 }).notNull(), // m1 | m2
  hintKey: varchar("hint_key", { length: 50 }).notNull(),
  penalty: integer("penalty").notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }).defaultNow().notNull(),
});

// Mission 2 Incident Payloads (Deterministically generated from M1 traits)
export const m2Payloads = pgTable("m2_payloads", {
  teamId: uuid("team_id").references(() => teams.id).primaryKey(),
  incidentVersion: varchar("incident_version", { length: 20 }).notNull().default("1.0"),
  evidenceJson: jsonb("evidence_json").notNull(),
  generatedFromTraitsHash: varchar("generated_from_traits_hash", { length: 64 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Mission 2 Final Submissions
export const m2Submissions = pgTable("m2_submissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id").references(() => teams.id).notNull().unique(),
  actionsJson: jsonb("actions_json").notNull(),
  tokenSpend: integer("token_spend").notNull().default(0),
  reasoning: text("reasoning").notNull(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
  baseScore: integer("base_score").notNull().default(0), // 0 - 50
  hintPenalty: integer("hint_penalty").notNull().default(0),
  finalScore: integer("final_score").notNull().default(0),
  breakdownJson: jsonb("breakdown_json").notNull(),
});

// Finalist Judge Bonus (0 - 5 points max per finalist team)
export const judgeBonuses = pgTable("judge_bonuses", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id").references(() => teams.id).notNull().unique(),
  judgeUserId: varchar("judge_user_id", { length: 100 }).notNull(),
  bonusScore: integer("bonus_score").notNull().default(0), // 0 to 5
  rubricJson: jsonb("rubric_json").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Admin Score Overrides (with mandatory reason for audit)
export const scoreOverrides = pgTable("score_overrides", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamId: uuid("team_id").references(() => teams.id).notNull(),
  adminUserId: varchar("admin_user_id", { length: 100 }).notNull(),
  missionKey: varchar("mission_key", { length: 20 }), // m1 | m2 | total
  delta: integer("delta").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Audit Events (Immutable record of state changes, overrides, bonuses, etc.)
export const auditEvents = pgTable("audit_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id").references(() => events.id),
  actorType: varchar("actor_type", { length: 50 }).notNull(), // admin | judge | system | team
  actorId: varchar("actor_id", { length: 100 }).notNull(),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }).notNull(),
  entityId: varchar("entity_id", { length: 100 }).notNull(),
  payloadJson: jsonb("payload_json").notNull().default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Future Cloud Cup integration awards hook
export const cloudCupAwards = pgTable("cloud_cup_awards", {
  id: uuid("id").defaultRandom().primaryKey(),
  sourceEventId: uuid("source_event_id").references(() => events.id).notNull(),
  targetIdentifier: varchar("target_identifier", { length: 100 }).notNull(),
  points: integer("points").notNull(),
  reason: varchar("reason", { length: 255 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
