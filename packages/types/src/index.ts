import { z } from "zod";

// ── Shared primitives ────────────────────────────────────────────────────────

export const LangSchema = z.enum(["en", "yo", "ha", "sw", "pcm", "ig", "tw", "zu"]);
export type Lang = z.infer<typeof LangSchema>;

export const DevotionalStatusSchema = z.enum(["draft", "in_review", "scheduled"]);
export type DevotionalStatus = z.infer<typeof DevotionalStatusSchema>;

export const StaffRoleSchema = z.enum(["writer", "editor", "admin"]);
export type StaffRole = z.infer<typeof StaffRoleSchema>;

export const TextStatusSchema = z.enum(["draft", "needs_review", "approved"]);
export type TextStatus = z.infer<typeof TextStatusSchema>;

export const AudioStatusSchema = z.enum(["generating", "needs_review", "approved", "failed"]);
export type AudioStatus = z.infer<typeof AudioStatusSchema>;

export const AppearanceSchema = z.enum(["system", "light", "dark"]);
export type Appearance = z.infer<typeof AppearanceSchema>;

export const SourceModeSchema = z.enum(["ai_draft", "by_hand", "source", "bible", "typed"]);
export type SourceMode = z.infer<typeof SourceModeSchema>;

// ── Reader auth ──────────────────────────────────────────────────────────────

export const OtpRequestSchema = z.object({
  phone: z.string().min(7).max(20),
  purpose: z.enum(["sign_in", "delete_account"]),
});

export const OtpVerifySchema = z.object({
  phone: z.string().min(7).max(20),
  code: z.string().length(6).regex(/^\d+$/),
  deviceLabel: z.string().max(200).optional(),
});

export const OtpVerifyResponseSchema = z.object({
  accessToken: z.string(),
  isNew: z.boolean(),
  hasProfile: z.boolean(),
});

// ── Reader profile ───────────────────────────────────────────────────────────

export const ProfileSchema = z.object({
  id: z.string().uuid(),
  country: z.string().length(2).optional(),
  timezone: z.string(),
  readingLang: LangSchema,
  listeningLang: LangSchema,
  reminderEnabled: z.boolean(),
  reminderTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  appearance: AppearanceSchema,
  textSize: z.enum(["standard", "large"]),
});

export const UpdateProfileSchema = ProfileSchema.partial().omit({ id: true });

// ── Streak ───────────────────────────────────────────────────────────────────

export const DayStatusSchema = z.enum(["read", "grace", "missed", "today", "upcoming", "none"]);
export type DayStatus = z.infer<typeof DayStatusSchema>;

export const StreakStatusSchema = z.enum(["active", "grace", "lost", "new"]);
export type StreakStatus = z.infer<typeof StreakStatusSchema>;

export const StreakSchema = z.object({
  current: z.number().int().min(0),
  longest: z.number().int().min(0),
  startedOn: z.string().nullable(),
  graceUsedThisWeek: z.boolean(),
  graceUsedOn: z.string().nullable(),
  thisWeek: z.array(
    z.object({
      date: z.string(),
      dayOfWeek: z.number().int().min(0).max(6),
      status: DayStatusSchema,
    })
  ).length(7),
  status: StreakStatusSchema,
});

export type Streak = z.infer<typeof StreakSchema>;

// ── Devotional (reader-facing) ───────────────────────────────────────────────

export const VersionSummarySchema = z.object({
  lang: LangSchema,
  title: z.string(),
  scriptureRef: z.string(),
  translationCode: z.string(),
  scriptureText: z.string(),
  reflection: z.string(),
  prayer: z.string(),
  shareLine: z.string(),
  textStatus: TextStatusSchema,
  audioAvailable: z.boolean(),
  audioDurationMs: z.number().int().optional(),
  sectionMarkers: z.object({
    scripture: z.number(),
    reflection: z.number(),
    prayer: z.number(),
  }).optional(),
  audioUrl: z.string().url().optional(),
  audioUrlAac: z.string().url().optional(),
});

export const DevotionalSummarySchema = z.object({
  id: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: DevotionalStatusSchema,
  versions: z.array(VersionSummarySchema),
});

export type DevotionalSummary = z.infer<typeof DevotionalSummarySchema>;

// ── Today response ───────────────────────────────────────────────────────────

export const TodayResponseSchema = z.object({
  devotional: DevotionalSummarySchema.nullable(),
  readState: z.object({
    isRead: z.boolean(),
    readAt: z.string().nullable(),
    source: z.enum(["read", "listen"]).nullable(),
  }),
  streak: StreakSchema,
  localDate: z.string(),
});

// ── Read event ───────────────────────────────────────────────────────────────

export const CreateReadEventSchema = z.object({
  devotionalId: z.string().uuid(),
  localDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  clientTime: z.string().datetime(),
  source: z.enum(["read", "listen"]),
  clientId: z.string().uuid(),
});

// ── Bookmark ─────────────────────────────────────────────────────────────────

export const BookmarkSchema = z.object({
  devotionalId: z.string().uuid(),
  date: z.string(),
  title: z.string(),
  scriptureRef: z.string(),
  createdAt: z.string().datetime(),
});

// ── Share ────────────────────────────────────────────────────────────────────

export const ShareStyleSchema = z.enum(["terracotta", "ivory", "night"]);
export const ShareFormatSchema = z.enum(["story", "square"]);
export type ShareStyle = z.infer<typeof ShareStyleSchema>;
export type ShareFormat = z.infer<typeof ShareFormatSchema>;

export const CreateShareSchema = z.object({
  devotionalId: z.string().uuid(),
  lang: LangSchema,
  style: ShareStyleSchema,
  format: ShareFormatSchema,
});

export const ShareResponseSchema = z.object({
  id: z.string(),
  url: z.string().url(),
});

// ── Staff: devotional ────────────────────────────────────────────────────────

export const CreateDevotionalSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string().min(1).max(80),
  scriptureRef: z.string().min(1),
  translationCode: z.string().default("KJV"),
  scriptureText: z.string().optional(),
  reflection: z.string().min(1),
  prayer: z.string().min(1),
  shareLine: z.string().max(140).optional(),
  note: z.string().max(500).optional(),
});

export const UpdateDevotionalSchema = CreateDevotionalSchema.partial().extend({
  version: z.number().int(),
});

export const SubmitDevotionalSchema = z.object({
  note: z.string().max(500).optional(),
});

export const SendBackDevotionalSchema = z.object({
  note: z.string().min(1).max(500),
});

export const ScheduleDevotionalSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

// ── Staff: team ───────────────────────────────────────────────────────────────

export const InviteStaffSchema = z.object({
  email: z.string().email(),
  role: StaffRoleSchema,
  reviewLangs: z.array(LangSchema).default([]),
});

// ── CSV import ───────────────────────────────────────────────────────────────

export const CsvRowSchema = z.object({
  date: z.string(),
  title: z.string(),
  scripture_ref: z.string(),
  translation: z.string().optional(),
  reflection: z.string(),
  prayer: z.string(),
  share_line: z.string().optional(),
  writer_email: z.string().optional(),
  note: z.string().optional(),
});

export const CsvImportReportSchema = z.object({
  total: z.number().int(),
  ready: z.number().int(),
  warnings: z.number().int(),
  errors: z.number().int(),
  rows: z.array(
    z.object({
      row: z.number().int(),
      date: z.string().optional(),
      title: z.string().optional(),
      issue: z.string(),
      severity: z.enum(["error", "warning"]),
    })
  ),
});

// ── Narration ────────────────────────────────────────────────────────────────

export const NarrateRequestSchema = z.object({
  voiceId: z.string().uuid(),
  pace: z.enum(["unhurried", "normal"]),
  background: z.enum(["none", "soft_piano"]),
});

export const LineReviewSchema = z.object({
  id: z.string().uuid(),
  idx: z.number().int(),
  section: z.enum(["scripture", "reflection", "prayer"]),
  text: z.string(),
  spokenText: z.string().nullable(),
  soundsLike: z.string().nullable(),
  startMs: z.number().int(),
  endMs: z.number().int(),
  take: z.string(),
  flagged: z.boolean(),
  flagNote: z.string().nullable(),
  fixedBy: z.string().nullable(),
});

// ── Error response ───────────────────────────────────────────────────────────

export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

export type ApiError = z.infer<typeof ApiErrorSchema>;
