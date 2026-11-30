import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  time,
  integer,
  date,
  jsonb,
  unique,
  primaryKey,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ── Enums ─────────────────────────────────────────────────────────────────────

export const staffRoleEnum = pgEnum("staff_role", ["writer", "editor", "admin"]);
export const staffStatusEnum = pgEnum("staff_status", ["invited", "active", "deactivated"]);
export const otpPurposeEnum = pgEnum("otp_purpose", ["sign_in", "delete_account"]);
export const devotionalStatusEnum = pgEnum("devotional_status", ["draft", "in_review", "scheduled"]);
export const textStatusEnum = pgEnum("text_status", ["draft", "needs_review", "approved"]);
export const audioStatusEnum = pgEnum("audio_status", ["generating", "needs_review", "approved", "failed"]);
export const scriptureModeEnum = pgEnum("scripture_mode", ["bible", "typed"]);
export const reflectionModeEnum = pgEnum("reflection_mode", ["ai_draft", "by_hand", "source"]);
export const appearanceEnum = pgEnum("appearance", ["system", "light", "dark"]);
export const textSizeEnum = pgEnum("text_size", ["standard", "large"]);
export const readSourceEnum = pgEnum("read_source", ["read", "listen"]);
export const revisionActionEnum = pgEnum("revision_action", [
  "created", "saved", "submitted", "sent_back", "scheduled",
  "unscheduled", "restored", "text_approved", "audio_approved",
]);
export const licenceStatusEnum = pgEnum("licence_status", ["public_domain", "licensed", "pending"]);
export const csvImportStatusEnum = pgEnum("csv_import_status", ["validated", "imported", "cancelled"]);
export const shareStyleEnum = pgEnum("share_style", ["terracotta", "ivory", "night"]);
export const shareFormatEnum = pgEnum("share_format", ["story", "square"]);

// ── Readers ───────────────────────────────────────────────────────────────────

export const readers = pgTable("readers", {
  id: uuid("id").primaryKey().defaultRandom(),
  phoneHash: text("phone_e164_hash").notNull().unique(),
  phoneEnc: text("phone_e164_enc").notNull(),
  country: text("country"),
  timezone: text("timezone").notNull().default("Africa/Lagos"),
  readingLang: text("reading_lang").notNull().default("en"),
  listeningLang: text("listening_lang").notNull().default("en"),
  reminderEnabled: boolean("reminder_enabled").notNull().default(false),
  reminderTime: time("reminder_time"),
  appearance: appearanceEnum("appearance").notNull().default("system"),
  textSize: textSizeEnum("text_size").notNull().default("standard"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const readerSessions = pgTable("reader_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  readerId: uuid("reader_id").notNull().references(() => readers.id, { onDelete: "cascade" }),
  refreshTokenHash: text("refresh_token_hash").notNull(),
  deviceLabel: text("device_label"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
});

export const otpChallenges = pgTable("otp_challenges", {
  id: uuid("id").primaryKey().defaultRandom(),
  phoneHash: text("phone_hash").notNull(),
  codeHash: text("code_hash").notNull(),
  purpose: otpPurposeEnum("purpose").notNull(),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  consumedAt: timestamp("consumed_at", { withTimezone: true }),
  ipHash: text("ip_hash"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  readerId: uuid("reader_id").notNull().references(() => readers.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Staff ─────────────────────────────────────────────────────────────────────

export const staffUsers = pgTable("staff_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull().default(""),
  role: staffRoleEnum("role").notNull(),
  reviewLangs: text("review_langs").array().notNull().default([]),
  status: staffStatusEnum("status").notNull().default("invited"),
  lastActiveAt: timestamp("last_active_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const staffInvites = pgTable("staff_invites", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  role: staffRoleEnum("role").notNull(),
  reviewLangs: text("review_langs").array().notNull().default([]),
  tokenHash: text("token_hash").notNull(),
  invitedBy: uuid("invited_by").references(() => staffUsers.id),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const staffMagicLinks = pgTable("staff_magic_links", {
  id: uuid("id").primaryKey().defaultRandom(),
  staffId: uuid("staff_id").notNull().references(() => staffUsers.id),
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  returnTo: text("return_to"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Devotionals ───────────────────────────────────────────────────────────────

export const devotionals = pgTable("devotionals", {
  id: uuid("id").primaryKey().defaultRandom(),
  date: date("date").notNull().unique(),
  status: devotionalStatusEnum("status").notNull().default("draft"),
  writerId: uuid("writer_id").references(() => staffUsers.id),
  editorId: uuid("editor_id").references(() => staffUsers.id),
  submittedNote: text("submitted_note"),
  sendbackNote: text("sendback_note"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  createdBy: uuid("created_by").references(() => staffUsers.id),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const versions = pgTable("versions", {
  id: uuid("id").primaryKey().defaultRandom(),
  devotionalId: uuid("devotional_id").notNull().references(() => devotionals.id, { onDelete: "cascade" }),
  lang: text("lang").notNull(),
  title: text("title").notNull().default(""),
  scriptureRef: text("scripture_ref").notNull().default(""),
  translationCode: text("translation_code").notNull().default("KJV"),
  scriptureText: text("scripture_text").notNull().default(""),
  scriptureMode: scriptureModeEnum("scripture_mode").notNull().default("bible"),
  scriptureOverridden: boolean("scripture_overridden").notNull().default(false),
  reflection: text("reflection").notNull().default(""),
  reflectionMode: reflectionModeEnum("reflection_mode").notNull().default("source"),
  prayer: text("prayer").notNull().default(""),
  prayerMode: reflectionModeEnum("prayer_mode").notNull().default("source"),
  shareLine: text("share_line").notNull().default(""),
  textStatus: textStatusEnum("text_status").notNull().default("draft"),
  textApprovedBy: uuid("text_approved_by").references(() => staffUsers.id),
  textApprovedAt: timestamp("text_approved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ unqDevotionalLang: unique().on(t.devotionalId, t.lang) }));

export const audioTracks = pgTable("audio_tracks", {
  id: uuid("id").primaryKey().defaultRandom(),
  versionId: uuid("version_id").notNull().references(() => versions.id, { onDelete: "cascade" }),
  voiceId: uuid("voice_id"),
  pace: text("pace").notNull().default("normal"),
  background: text("background").notNull().default("none"),
  status: audioStatusEnum("status").notNull().default("generating"),
  durationMs: integer("duration_ms"),
  fileKey: text("file_key"),
  compressedKey: text("compressed_key"),
  bytes: integer("bytes"),
  sectionMarkers: jsonb("section_markers"),
  approvedBy: uuid("approved_by").references(() => staffUsers.id),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  isLive: boolean("is_live").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const audioLines = pgTable("audio_lines", {
  id: uuid("id").primaryKey().defaultRandom(),
  trackId: uuid("track_id").notNull().references(() => audioTracks.id, { onDelete: "cascade" }),
  idx: integer("idx").notNull(),
  section: text("section").notNull(),
  text: text("text").notNull(),
  spokenText: text("spoken_text"),
  soundsLike: text("sounds_like"),
  startMs: integer("start_ms"),
  endMs: integer("end_ms"),
  take: text("take").notNull().default("ai_v1"),
  takeKey: text("take_key"),
  flagged: boolean("flagged").notNull().default(false),
  flagNote: text("flag_note"),
  fixedBy: text("fixed_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const pronunciations = pgTable("pronunciations", {
  id: uuid("id").primaryKey().defaultRandom(),
  lang: text("lang"),
  word: text("word").notNull(),
  spokenText: text("spoken_text"),
  soundsLike: text("sounds_like"),
  createdBy: uuid("created_by").references(() => staffUsers.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ unqLangWord: unique().on(t.lang, t.word) }));

export const voices = pgTable("voices", {
  id: uuid("id").primaryKey().defaultRandom(),
  provider: text("provider").notNull(),
  providerVoiceId: text("provider_voice_id").notNull(),
  lang: text("lang").notNull(),
  name: text("name").notNull(),
  styleLabel: text("style_label"),
});

export const revisions = pgTable("revisions", {
  id: uuid("id").primaryKey().defaultRandom(),
  devotionalId: uuid("devotional_id").notNull().references(() => devotionals.id, { onDelete: "cascade" }),
  versionId: uuid("version_id"),
  authorStaffId: uuid("author_staff_id").references(() => staffUsers.id),
  action: revisionActionEnum("action").notNull(),
  note: text("note"),
  snapshot: jsonb("snapshot"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Reader activity ───────────────────────────────────────────────────────────

export const readEvents = pgTable("read_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  readerId: uuid("reader_id").notNull().references(() => readers.id, { onDelete: "cascade" }),
  devotionalId: uuid("devotional_id").notNull().references(() => devotionals.id),
  localDate: date("local_date").notNull(),
  clientTime: timestamp("client_time", { withTimezone: true }).notNull(),
  syncedAt: timestamp("synced_at", { withTimezone: true }).notNull().defaultNow(),
  source: readSourceEnum("source").notNull().default("read"),
}, (t) => ({ unqReaderDevotional: unique().on(t.readerId, t.devotionalId) }));

export const streakState = pgTable("streak_state", {
  readerId: uuid("reader_id").primaryKey().references(() => readers.id, { onDelete: "cascade" }),
  current: integer("current").notNull().default(0),
  longest: integer("longest").notNull().default(0),
  startedOn: date("started_on"),
  graceUsedOn: date("grace_used_on"),
  weekStart: date("week_start"),
  computedAt: timestamp("computed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bookmarks = pgTable("bookmarks", {
  readerId: uuid("reader_id").notNull().references(() => readers.id, { onDelete: "cascade" }),
  devotionalId: uuid("devotional_id").notNull().references(() => devotionals.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ pk: primaryKey({ columns: [t.readerId, t.devotionalId] }) }));

// ── Sharing ───────────────────────────────────────────────────────────────────

export const shares = pgTable("shares", {
  id: text("id").primaryKey(),
  devotionalId: uuid("devotional_id").notNull().references(() => devotionals.id),
  lang: text("lang").notNull(),
  style: shareStyleEnum("style").notNull(),
  format: shareFormatEnum("format").notNull(),
  referrerHash: text("referrer_hash"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shareEvents = pgTable("share_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  shareId: text("share_id"),
  readerId: uuid("reader_id"),
  target: text("target").notNull(),
  style: shareStyleEnum("style"),
  format: shareFormatEnum("format"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Scripture ─────────────────────────────────────────────────────────────────

export const verses = pgTable("verses", {
  translationCode: text("translation_code").notNull(),
  book: text("book").notNull(),
  chapter: integer("chapter").notNull(),
  verse: integer("verse").notNull(),
  text: text("text").notNull(),
}, (t) => ({ pk: primaryKey({ columns: [t.translationCode, t.book, t.chapter, t.verse] }) }));

export const translations = pgTable("translations", {
  code: text("code").primaryKey(),
  lang: text("lang").notNull(),
  name: text("name").notNull(),
  licenceStatus: licenceStatusEnum("licence_status").notNull().default("pending"),
  attributionText: text("attribution_text"),
});

// ── CSV import ────────────────────────────────────────────────────────────────

export const csvImports = pgTable("csv_imports", {
  id: uuid("id").primaryKey().defaultRandom(),
  staffId: uuid("staff_id").notNull().references(() => staffUsers.id),
  filename: text("filename").notNull(),
  status: csvImportStatusEnum("status").notNull().default("validated"),
  report: jsonb("report"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Audit ─────────────────────────────────────────────────────────────────────

export const auditLog = pgTable("audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  actor: uuid("actor"),
  action: text("action").notNull(),
  target: text("target"),
  ipHash: text("ip_hash"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Relations ─────────────────────────────────────────────────────────────────

export const devotionalsRelations = relations(devotionals, ({ many }) => ({
  versions: many(versions),
  readEvents: many(readEvents),
  revisions: many(revisions),
}));

export const versionsRelations = relations(versions, ({ one, many }) => ({
  devotional: one(devotionals, { fields: [versions.devotionalId], references: [devotionals.id] }),
  audioTracks: many(audioTracks),
}));

export const readersRelations = relations(readers, ({ many }) => ({
  sessions: many(readerSessions),
  readEvents: many(readEvents),
  bookmarks: many(bookmarks),
}));

export const readEventsRelations = relations(readEvents, ({ one }) => ({
  reader: one(readers, { fields: [readEvents.readerId], references: [readers.id] }),
  devotional: one(devotionals, { fields: [readEvents.devotionalId], references: [devotionals.id] }),
}));

export const bookmarksRelations = relations(bookmarks, ({ one }) => ({
  reader: one(readers, { fields: [bookmarks.readerId], references: [readers.id] }),
  devotional: one(devotionals, { fields: [bookmarks.devotionalId], references: [devotionals.id] }),
}));

export const audioTracksRelations = relations(audioTracks, ({ one, many }) => ({
  version: one(versions, { fields: [audioTracks.versionId], references: [versions.id] }),
  lines: many(audioLines),
}));

export const audioLinesRelations = relations(audioLines, ({ one }) => ({
  track: one(audioTracks, { fields: [audioLines.trackId], references: [audioTracks.id] }),
}));

export const readerSessionsRelations = relations(readerSessions, ({ one }) => ({
  reader: one(readers, { fields: [readerSessions.readerId], references: [readers.id] }),
}));
