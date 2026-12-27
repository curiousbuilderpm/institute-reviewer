import { z } from "zod";
import { CITIES, REPORT_REASON_KEYS } from "@/lib/constants";
import {
  CELEBRATION_KINDS,
  EMPLOYMENT_TYPES,
  GUILD_CLUBS,
  GUILD_LIMITS,
  GUILD_PERSONA_KEYS,
  GUILD_POST_TYPE_KEYS,
  GUILD_REACTION_KEYS,
  GUILD_SORTS,
  TUITION_MODES,
  TUITION_OFFERING,
  type GuildPostType,
} from "./constants";

const keys = <T extends readonly { key: string }[]>(list: T) =>
  list.map((x) => x.key) as [T[number]["key"], ...T[number]["key"][]];

const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .optional()
    .transform((v) => (v ? v : undefined));

const optEnum = <T extends [string, ...string[]]>(values: T) =>
  z
    .union([z.enum(values), z.literal("")])
    .optional()
    .transform((v) => (v ? (v as T[number]) : undefined));

/** "#Maths, physics , class-10" → ["maths", "physics", "class-10"] */
export function parseTags(raw: string | string[] | undefined): string[] {
  const parts = Array.isArray(raw) ? raw : (raw ?? "").split(",");
  const out: string[] = [];
  for (const p of parts) {
    const t = p
      .trim()
      .replace(/^#+/, "")
      .toLowerCase()
      .replace(/[^a-z0-9\- ]/g, "")
      .replace(/\s+/g, "-")
      .slice(0, 24);
    if (t.length >= 2 && !out.includes(t)) out.push(t);
  }
  return out.slice(0, GUILD_LIMITS.tags);
}

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "https:" || u.protocol === "http:";
    } catch {
      return false;
    }
  }, "Enter a full link starting with https://");

/** Type-specific fields, validated per post type. */
export const POST_METADATA = {
  job: z.object({
    role: z.string().trim().min(2, "Add the role, e.g. 'Primary Maths Teacher'").max(80),
    employment: z.enum(keys(EMPLOYMENT_TYPES)).default("full_time"),
    subjects: optText(80),
    experience: optText(60),
    salary: optText(60),
    contact: optText(120),
  }),
  tuition: z.object({
    offering: z.enum(keys(TUITION_OFFERING)).default("offering"),
    subjects: z.string().trim().min(2, "Add the subject(s)").max(80),
    grades: optText(40),
    mode: z.enum(keys(TUITION_MODES)).default("offline"),
    fee: optText(60),
    contact: optText(120),
  }),
  institute_ad: z.object({
    cta: optText(40),
    eventDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date")
      .optional()
      .or(z.literal("").transform(() => undefined)),
    contact: optText(120),
  }),
  celebration: z.object({ kind: z.enum(keys(CELEBRATION_KINDS)).default("milestone") }),
  club_update: z.object({}),
  discussion: z.object({}),
} satisfies Record<GuildPostType, z.ZodType>;

export type PostMetadata = { [K in GuildPostType]: z.infer<(typeof POST_METADATA)[K]> };

const CLUB_SLUGS = GUILD_CLUBS.map((c) => c.slug) as [string, ...string[]];

export const guildPostSchema = z
  .object({
    postType: z.enum(GUILD_POST_TYPE_KEYS, { error: "Pick what kind of post this is" }),
    title: z.string().trim().min(3, "Add a title (3+ characters)").max(GUILD_LIMITS.title),
    body: z
      .string()
      .trim()
      .min(1, "Write something")
      .max(GUILD_LIMITS.body, `Keep it under ${GUILD_LIMITS.body} characters`),
    displayName: z.string().trim().min(2, "Add the name to post as (2+ characters)").max(GUILD_LIMITS.displayName),
    roleTag: optEnum(GUILD_PERSONA_KEYS),
    institutionId: z
      .string()
      .uuid()
      .optional()
      .or(z.literal("").transform(() => undefined)),
    clubSlug: optEnum(CLUB_SLUGS),
    city: optEnum(CITIES.map((c) => c.slug) as [string, ...string[]]),
    tags: z
      .union([z.string(), z.array(z.string())])
      .optional()
      .transform(parseTags),
    linkUrl: httpUrl.optional().or(z.literal("").transform(() => undefined)),
    metadata: z.record(z.string(), z.unknown()).default({}),
  })
  .strict()
  .superRefine((v, ctx) => {
    const meta = POST_METADATA[v.postType].safeParse(v.metadata);
    if (!meta.success) {
      const i = meta.error.issues[0];
      ctx.addIssue({ code: "custom", message: i.message, path: ["metadata", ...i.path.map(String)] });
    }
    if (v.postType === "institute_ad" && !v.institutionId) {
      ctx.addIssue({
        code: "custom",
        message: "Institute ads must name the institute, so parents can see its ratings",
        path: ["institutionId"],
      });
    }
    if (v.postType === "club_update" && !v.clubSlug) {
      ctx.addIssue({ code: "custom", message: "Pick the club this update is for", path: ["clubSlug"] });
    }
  })
  .transform((v) => ({ ...v, metadata: POST_METADATA[v.postType].parse(v.metadata) as Record<string, unknown> }));
export type GuildPostInput = z.input<typeof guildPostSchema>;

export const guildCommentSchema = z
  .object({
    postId: z.string().uuid(),
    parentId: z
      .string()
      .uuid()
      .optional()
      .or(z.literal("").transform(() => undefined)),
    body: z.string().trim().min(1, "Write a comment").max(GUILD_LIMITS.comment),
    displayName: z.string().trim().min(2, "Add the name to comment as").max(GUILD_LIMITS.displayName),
  })
  .strict();

export const guildProfileSchema = z
  .object({
    displayName: z.string().trim().min(2, "Add a display name (2+ characters)").max(GUILD_LIMITS.displayName),
    personaTag: optEnum(GUILD_PERSONA_KEYS),
    headline: optText(GUILD_LIMITS.headline),
    city: optEnum(CITIES.map((c) => c.slug) as [string, ...string[]]),
    institutionId: z
      .string()
      .uuid()
      .optional()
      .or(z.literal("").transform(() => undefined)),
    bridgeNotes: optText(GUILD_LIMITS.bridgeNotes),
  })
  .strict();

export const guildReactionSchema = z.object({ postId: z.string().uuid(), type: z.enum(GUILD_REACTION_KEYS) });

export const guildReportSchema = z
  .object({
    postId: z.string().uuid().optional(),
    commentId: z.string().uuid().optional(),
    reason: z.enum(REPORT_REASON_KEYS),
    details: optText(500),
  })
  .refine((v) => !!v.postId !== !!v.commentId, "Report one post or one comment");

/** Feed search params: parsed defensively, never trusted. */
export const guildQuerySchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  city: z
    .enum(CITIES.map((c) => c.slug) as [string, ...string[]])
    .optional()
    .catch(undefined),
  type: z.enum(GUILD_POST_TYPE_KEYS).optional().catch(undefined),
  sort: z
    .enum(GUILD_SORTS.map((s) => s.key) as [string, ...string[]])
    .optional()
    .catch(undefined),
  institution: z
    .string()
    .trim()
    .max(120)
    .regex(/^[a-z0-9-]+$/)
    .optional()
    .catch(undefined),
  /** Jobs board only. */
  kind: z.enum(["job", "tuition"]).optional().catch(undefined),
  mode: z.enum(keys(TUITION_MODES)).optional().catch(undefined),
  subject: z.string().trim().max(40).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(20).optional().catch(undefined),
});
export type GuildQuery = z.infer<typeof guildQuerySchema>;
