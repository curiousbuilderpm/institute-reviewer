import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { FEE_BAND_KEYS, INSTITUTION_TYPES, REPORT_REASON_KEYS, STAGE_KEYS } from "@/lib/constants";

const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

const ts = (name: string) => timestamp(name, { withTimezone: true });

// ── Enums ──────────────────────────────────────────────────────────────────
// V2: `ALTER TYPE institution_type ADD VALUE 'coaching_institute'` — additive, non-breaking.
export const institutionType = pgEnum("institution_type", INSTITUTION_TYPES);
export const feeBand = pgEnum("fee_band", FEE_BAND_KEYS);
export const verificationStatus = pgEnum("verification_status", [
  "unverified", // listed from public data
  "verified", // details checked by Shala staff
  "claimed", // institution rep verified + manages profile
]);
export const userRole = pgEnum("user_role", ["parent", "moderator", "admin"]);
export const reviewStatus = pgEnum("review_status", ["pending", "approved", "rejected", "flagged"]);
export const stage = pgEnum("stage", STAGE_KEYS);
export const otpChannel = pgEnum("otp_channel", ["sms", "whatsapp"]);
export const reportReason = pgEnum("report_reason", REPORT_REASON_KEYS);
export const reporterKind = pgEnum("reporter_kind", ["parent", "institution", "anonymous"]);
export const reportStatus = pgEnum("report_status", ["open", "upheld", "dismissed"]);
export const replyStatus = pgEnum("reply_status", ["pending", "approved", "rejected"]);
export const dataRequestKind = pgEnum("data_request_kind", ["export", "deletion", "correction"]);
export const dataRequestStatus = pgEnum("data_request_status", ["received", "completed"]);

// ── Identity ───────────────────────────────────────────────────────────────
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** E.164, e.g. +919876543210. NEVER rendered publicly; masked in /me. */
  phoneE164: text("phone_e164").notNull().unique(),
  phoneVerifiedAt: ts("phone_verified_at"),
  /** Optional, for review-status notifications only. Disposable domains blocked. */
  email: text("email"),
  role: userRole("role").notNull().default("parent"),
  /** Shown as "Verified Parent · <city>" — self-declared, optional. */
  city: text("city"),
  createdAt: ts("created_at").notNull().defaultNow(),
  lastLoginAt: ts("last_login_at"),
});

export const otpChallenges = pgTable(
  "otp_challenges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    phoneE164: text("phone_e164").notNull(),
    /** sha256(code + pepper). The plain code is never stored. */
    codeHash: text("code_hash").notNull(),
    channel: otpChannel("channel").notNull(),
    attempts: smallint("attempts").notNull().default(0),
    expiresAt: ts("expires_at").notNull(),
    consumedAt: ts("consumed_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("otp_phone_idx").on(t.phoneE164, t.createdAt)],
);

export const sessions = pgTable(
  "sessions",
  {
    /** sha256 of the opaque cookie token — a DB leak does not leak live sessions. */
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: ts("expires_at").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/** Append-only consent ledger (DPDP: purpose-specific, withdrawable, provable). */
export const consents = pgTable(
  "consents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: text("purpose").notNull(), // phone_verification | email_notifications | review_publication
    granted: boolean("granted").notNull(),
    policyVersion: text("policy_version").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("consents_user_idx").on(t.userId)],
);

// ── Catalogue ──────────────────────────────────────────────────────────────
export const institutions = pgTable(
  "institutions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    type: institutionType("type").notNull(),
    city: text("city").notNull(), // CitySlug
    locality: text("locality").notNull(),
    pincode: text("pincode").notNull(),
    address: text("address"),
    boards: text("boards").array().notNull().default(sql`'{}'::text[]`),
    gradesLabel: text("grades_label").notNull(), // "Playgroup – UKG"
    ageMinYears: doublePrecision("age_min_years"),
    ageMaxYears: doublePrecision("age_max_years"),
    feeBand: feeBand("fee_band").notNull(),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    verificationStatus: verificationStatus("verification_status").notNull().default("unverified"),
    website: text("website"),
    establishedYear: integer("established_year"),
    description: text("description"),
    isDemo: boolean("is_demo").notNull().default(false),
    search: tsvector("search").generatedAlwaysAs(
      sql`to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(locality,'') || ' ' || coalesce(city,'') || ' ' || coalesce(pincode,''))`,
    ),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("institutions_city_type_idx").on(t.city, t.type),
    index("institutions_search_idx").using("gin", t.search),
    index("institutions_boards_idx").using("gin", t.boards),
  ],
);

/** Lookup table mirroring PARAMETERS so reports/BI can join on it. */
export const reviewParameters = pgTable("review_parameters", {
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  description: text("description").notNull(),
  appliesTo: text("applies_to").array().notNull(),
  sortOrder: smallint("sort_order").notNull(),
});

// ── Reviews ────────────────────────────────────────────────────────────────
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    institutionId: uuid("institution_id")
      .notNull()
      .references(() => institutions.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: reviewStatus("status").notNull().default("pending"),
    overallRating: smallint("overall_rating").notNull(),
    wouldRecommend: boolean("would_recommend").notNull(),
    stage: stage("stage").notNull(),
    cohortYear: integer("cohort_year"),
    board: text("board"),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    pros: text("pros"),
    cons: text("cons"),
    advice: text("advice"),
    /** Snapshot of the reviewer's city at submission, for "Verified Parent · City". */
    reviewerCity: text("reviewer_city"),
    /** Output of automated checks: { pii: [...], profanity: [...], risk: [...] } */
    autoFlags: jsonb("auto_flags").$type<{ pii: string[]; profanity: string[]; risk: string[] }>(),
    moderationNote: text("moderation_note"),
    moderatedBy: uuid("moderated_by").references(() => users.id, { onDelete: "set null" }),
    moderatedAt: ts("moderated_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    // One review per parent per institution (edit instead of re-post).
    uniqueIndex("reviews_user_institution_uq").on(t.userId, t.institutionId),
    index("reviews_institution_status_idx").on(t.institutionId, t.status),
    index("reviews_status_created_idx").on(t.status, t.createdAt),
  ],
);

export const reviewRatings = pgTable(
  "review_ratings",
  {
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    parameterKey: text("parameter_key")
      .notNull()
      .references(() => reviewParameters.key),
    score: smallint("score").notNull(), // 1..5, CHECK added in migration
    /** FB-005: optional parent comment on this one topic (≤ 280 chars, screened like all review text). */
    comment: text("comment"),
  },
  (t) => [
    primaryKey({ columns: [t.reviewId, t.parameterKey] }),
    index("review_ratings_param_idx").on(t.parameterKey),
  ],
);

/** Report / dispute intake. A report never auto-hides a review. */
export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    reporterUserId: uuid("reporter_user_id").references(() => users.id, { onDelete: "set null" }),
    reporterKind: reporterKind("reporter_kind").notNull(),
    reason: reportReason("reason").notNull(),
    details: text("details").notNull(),
    /** Only for institution disputes, so moderators can verify the sender. Not public. */
    contactEmail: text("contact_email"),
    status: reportStatus("status").notNull().default("open"),
    resolutionNote: text("resolution_note"),
    resolvedBy: uuid("resolved_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: ts("created_at").notNull().defaultNow(),
    resolvedAt: ts("resolved_at"),
  },
  (t) => [index("reports_status_idx").on(t.status, t.createdAt)],
);

/** Right of reply: one public institution response per review, moderated. */
export const institutionReplies = pgTable("institution_replies", {
  id: uuid("id").primaryKey().defaultRandom(),
  reviewId: uuid("review_id")
    .notNull()
    .unique()
    .references(() => reviews.id, { onDelete: "cascade" }),
  institutionId: uuid("institution_id")
    .notNull()
    .references(() => institutions.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  responderName: text("responder_name").notNull(), // "Principal's office"
  contactEmail: text("contact_email").notNull(), // not public
  status: replyStatus("status").notNull().default("pending"),
  createdAt: ts("created_at").notNull().defaultNow(),
  moderatedAt: ts("moderated_at"),
});

export const savedInstitutions = pgTable(
  "saved_institutions",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    institutionId: uuid("institution_id")
      .notNull()
      .references(() => institutions.id, { onDelete: "cascade" }),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.institutionId] })],
);

/** DPDP data-principal requests. Kept (without PII) after account deletion as proof of handling. */
export const dataRequests = pgTable("data_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  kind: dataRequestKind("kind").notNull(),
  status: dataRequestStatus("status").notNull().default("received"),
  createdAt: ts("created_at").notNull().defaultNow(),
  completedAt: ts("completed_at"),
});

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorUserId: uuid("actor_user_id"),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    meta: jsonb("meta"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("audit_entity_idx").on(t.entity, t.entityId)],
);

/** Sliding-window rate limiting. Swap for Redis/Upstash at scale. */
export const rateLimitEvents = pgTable(
  "rate_limit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bucket: text("bucket").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("rate_limit_bucket_idx").on(t.bucket, t.createdAt)],
);

export type Institution = typeof institutions.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type User = typeof users.$inferSelect;
