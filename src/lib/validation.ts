import { z } from "zod";
import {
  BOARDS,
  CITIES,
  DETAIL_PARAMETER_KEYS,
  FEE_BAND_KEYS,
  INSTITUTION_TYPES,
  PARAMETER_KEYS,
  REPORT_REASON_KEYS,
  STAGE_KEYS,
} from "./constants";
import { isDisposableEmail } from "./moderation";

/** Accepts "98765 43210", "+91-98765-43210", "09876543210" → "+919876543210". */
export function normalizeIndianMobile(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "");
  const m = digits.match(/^(?:\+?91|0)?([6-9]\d{9})$/);
  return m ? `+91${m[1]}` : null;
}

export function maskPhone(e164: string): string {
  // +919876543210 → +91 98•••••210
  const local = e164.replace(/^\+91/, "");
  return `+91 ${local.slice(0, 2)}•••••${local.slice(-3)}`;
}

export const phoneSchema = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizeIndianMobile(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit Indian mobile number" });
      return z.NEVER;
    }
    return n;
  });

export const requestOtpSchema = z.object({
  phone: phoneSchema,
  channel: z.enum(["sms", "whatsapp"]),
  consent: z.literal("on", { error: "Please accept the privacy notice to continue" }),
});

export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email")
  .refine((e) => !isDisposableEmail(e), "Disposable email addresses are not accepted");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .optional()
    .transform((v) => (v ? v : undefined));

export const reviewInputSchema = z
  .object({
    institutionId: z.string().uuid("Pick a nursery or school"),
    overallRating: z.coerce.number().int().min(1, "Give an overall rating").max(5),
    wouldRecommend: z.boolean(),
    stage: z.enum(STAGE_KEYS, { error: "Pick your child's stage" }),
    cohortYear: z.coerce
      .number()
      .int()
      .min(2000)
      .max(new Date().getFullYear() + 1)
      .optional(),
    board: z.enum(BOARDS).optional(),
    title: z.string().trim().min(5, "Add a short headline").max(90),
    summary: z
      .string()
      .trim()
      .min(20, "Write at least 20 characters")
      .max(600, "Keep the summary under 600 characters"),
    ratings: z
      .record(z.string(), z.coerce.number().int().min(1).max(5))
      .refine(
        (r) => Object.keys(r).every((k) => (DETAIL_PARAMETER_KEYS as string[]).includes(k)),
        "Unknown parameter",
      )
      .default({}),
    /** FB-005: optional one-line comment per rated parameter. */
    ratingComments: z
      .record(z.string(), z.string().trim().max(280, "Keep each topic comment under 280 characters"))
      .default({})
      .transform((r) => Object.fromEntries(Object.entries(r).filter(([, v]) => v.length > 0))),
    pros: optionalText(800),
    cons: optionalText(800),
    advice: optionalText(500),
    reviewerCity: z.enum(CITIES.map((c) => c.slug) as [string, ...string[]]).optional(),
    attestGenuine: z.literal(true, { error: "Please confirm this is your genuine experience" }),
    attestNoNames: z.literal(true, { error: "Please confirm you have not named individuals" }),
  })
  .strict()
  .refine((v) => Object.keys(v.ratingComments).every((k) => k in v.ratings), {
    message: "A topic comment needs a rating for that topic",
    path: ["ratingComments"],
  });
export type ReviewInput = z.infer<typeof reviewInputSchema>;

export const reportSchema = z.object({
  reviewId: z.string().uuid(),
  reporterKind: z.enum(["parent", "institution", "anonymous"]),
  reason: z.enum(REPORT_REASON_KEYS),
  details: z.string().trim().min(10, "Tell us a little more (10+ characters)").max(1500),
  contactEmail: z.string().trim().email().optional().or(z.literal("").transform(() => undefined)),
  replyBody: z.string().trim().max(1200).optional().or(z.literal("").transform(() => undefined)),
  responderName: z.string().trim().max(80).optional().or(z.literal("").transform(() => undefined)),
});

/** Directory search params — parsed defensively, never trusted. */
export const directoryQuerySchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  city: z.enum(CITIES.map((c) => c.slug) as [string, ...string[]]).optional().catch(undefined),
  type: z.enum(INSTITUTION_TYPES).optional().catch(undefined),
  board: z.enum(BOARDS).optional().catch(undefined),
  fee: z.enum(FEE_BAND_KEYS).optional().catch(undefined),
  verified: z
    .enum(["1"])
    .optional()
    .catch(undefined),
  /** Child's age in years (FB-001). URL-only; never persisted. */
  age: z.coerce.number().min(0.5).max(18).multipleOf(0.5).optional().catch(undefined),
  params: z
    .string()
    .optional()
    .transform((v) =>
      (v ?? "")
        .split(",")
        .filter((k): k is (typeof PARAMETER_KEYS)[number] => (PARAMETER_KEYS as readonly string[]).includes(k)),
    )
    .catch([]),
  sort: z.enum(["match", "rating", "reviews", "name"]).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(50).optional().catch(undefined),
  /** Map / list discovery. Map is opt-in because its tiles come from a third party. */
  view: z.enum(["list", "map"]).optional().catch(undefined),
});
export type DirectoryQuery = z.infer<typeof directoryQuerySchema>;

export function firstParam(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

export function flattenSearchParams(sp: Record<string, string | string[] | undefined>) {
  return Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, firstParam(v)]));
}
