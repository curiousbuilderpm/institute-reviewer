/**
 * Domain constants shared by the DB schema, validation, seed and UI.
 * Adding a new institution type later (coaching_institute, college) means:
 *   1. add it to INSTITUTION_TYPES here,
 *   2. generate a migration (ALTER TYPE institution_type ADD VALUE ...),
 *   3. tag which PARAMETERS apply to it via `appliesTo`.
 * Nothing else in V1 hard-codes the two V1 types.
 */

export const INSTITUTION_TYPES = ["nursery", "school"] as const;
export type InstitutionType = (typeof INSTITUTION_TYPES)[number];

export const INSTITUTION_TYPE_LABEL: Record<InstitutionType, string> = {
  nursery: "Nursery / Preschool",
  school: "K-12 School",
};

export const BOARDS = [
  "CBSE",
  "ICSE/ISC",
  "IB",
  "IGCSE",
  "State Board",
  "Montessori",
  "Waldorf",
  "Reggio Emilia",
] as const;
export type Board = (typeof BOARDS)[number];

export const CITIES = [
  { slug: "bengaluru", name: "Bengaluru" },
  { slug: "mumbai", name: "Mumbai" },
  { slug: "delhi-ncr", name: "Delhi NCR" },
  { slug: "hyderabad", name: "Hyderabad" },
  { slug: "pune", name: "Pune" },
] as const;
export type CitySlug = (typeof CITIES)[number]["slug"];

export function cityName(slug: string): string {
  return CITIES.find((c) => c.slug === slug)?.name ?? slug;
}

/** Annual tuition bands, INR. */
export const FEE_BANDS = [
  { key: "under_50k", label: "Under ₹50k / yr" },
  { key: "50k_1l", label: "₹50k – 1L / yr" },
  { key: "1l_2l", label: "₹1L – 2L / yr" },
  { key: "2l_4l", label: "₹2L – 4L / yr" },
  { key: "above_4l", label: "Above ₹4L / yr" },
] as const;
export type FeeBand = (typeof FEE_BANDS)[number]["key"];
export const FEE_BAND_KEYS = FEE_BANDS.map((f) => f.key) as [FeeBand, ...FeeBand[]];

export function feeBandLabel(key: string): string {
  return FEE_BANDS.find((f) => f.key === key)?.label ?? key;
}

export const STAGES = [
  { key: "playgroup", label: "Playgroup", for: ["nursery"] },
  { key: "nursery", label: "Nursery", for: ["nursery", "school"] },
  { key: "kg", label: "KG (LKG/UKG)", for: ["nursery", "school"] },
  { key: "primary", label: "Primary (1–5)", for: ["school"] },
  { key: "middle", label: "Middle (6–8)", for: ["school"] },
  { key: "secondary", label: "Secondary (9–10)", for: ["school"] },
  { key: "senior_secondary", label: "Senior Secondary (11–12)", for: ["school"] },
] as const;
export type Stage = (typeof STAGES)[number]["key"];
export const STAGE_KEYS = STAGES.map((s) => s.key) as [Stage, ...Stage[]];

export function stageLabel(key: string): string {
  return STAGES.find((s) => s.key === key)?.label ?? key;
}

/**
 * Child's age choices for the directory filter (FB-001): half-years up to 6,
 * where nursery admission hinges on months, then whole years.
 * The chosen age lives only in the URL; it is never stored.
 */
export const CHILD_AGES = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17] as const;

export function formatAge(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function ageRangeLabel(min: number | null | undefined, max: number | null | undefined): string | null {
  if (min == null || max == null) return null;
  return `Ages ${formatAge(min)}–${formatAge(max)}`;
}

/**
 * Selectable review parameters. `overall` is mandatory on every review;
 * every other parameter is opt-in for the reviewer and opt-in as a
 * ranking weight for the searcher.
 *
 * Every score is parent SATISFACTION on a 1–5 scale: higher is always better
 * (FB-003). `short` labels are worded so they cannot be read as an amount
 * ("Fee fairness", not "Fees"), and `low` / `high` say what 1★ and 5★ mean.
 *
 * `keywords` drive the category filter on written feedback (FB-004, see
 * lib/snippets.ts). Matching is per sentence, case-insensitive, whole word
 * with an optional plural "s"/"es". Keep them specific: "app" would be too
 * broad as a prefix, so prefixes are never matched.
 */
export const PARAMETERS = [
  {
    key: "overall",
    label: "Overall",
    short: "Overall",
    description: "Your overall experience and whether you'd recommend it.",
    low: "Would not choose it again",
    high: "Would happily choose it again",
    keywords: [],
    appliesTo: ["nursery", "school"],
  },
  {
    key: "academics",
    label: "Teaching quality & curriculum",
    short: "Teaching quality",
    description: "Teaching quality, curriculum delivery, homework load, learning outcomes.",
    low: "Weak teaching, little real learning",
    high: "Engaging teaching, child clearly learning",
    keywords: ["teacher", "teaching", "taught", "academic", "academics", "curriculum", "learning", "learn", "homework", "exam", "phonics", "concept", "reading", "maths", "math", "science", "rote", "worksheet", "syllabus"],
    appliesTo: ["nursery", "school"],
  },
  {
    key: "admissions",
    label: "Admission fairness & waitlist transparency",
    short: "Admission fairness",
    description: "Clear criteria, fair waitlist, no donation/capitation pressure.",
    low: "Opaque criteria, donation pressure",
    high: "Clear criteria, fair waitlist, no donations",
    keywords: ["admission", "waitlist", "wait-list", "waiting list", "interview", "donation", "capitation", "seat", "building fund", "criteria", "entrance", "lottery"],
    appliesTo: ["nursery", "school"],
  },
  {
    key: "staff",
    label: "Staff stability & teacher-to-child ratio",
    short: "Staff stability",
    description: "Class sizes, assistant teachers, how often teachers change mid-year.",
    low: "Large classes, teachers keep changing",
    high: "Small classes, same teachers all year",
    keywords: ["staff", "turnover", "ratio", "class size", "classes", "stretched", "assistant", "teacher changes", "teachers changed", "teacher changed", "changed twice", "left mid", "mid-year"],
    appliesTo: ["nursery", "school"],
  },
  {
    key: "inclusion",
    label: "SEN support & inclusion",
    short: "SEN support",
    description: "Support for special educational needs, shadow teachers, counsellors.",
    low: "Little or no support for special needs",
    high: "Trained staff and real accommodations",
    keywords: ["special needs", "special educational", "sen", "inclusive", "inclusion", "counsellor", "counselor", "shadow teacher", "therapy", "therapist", "speech", "autism", "adhd", "dyslexia", "accommodation"],
    appliesTo: ["nursery", "school"],
  },
  {
    key: "transport",
    label: "Transport safety & GPS tracking",
    short: "Transport safety",
    description: "Bus availability, GPS tracking, attendants, pickup/drop protocols.",
    low: "Unreliable, no tracking or attendant",
    high: "GPS-tracked, attendant on board, on time",
    keywords: ["bus", "van", "transport", "pickup", "pick-up", "drop", "gps", "route", "driver", "attendant", "commute", "traffic", "tracking", "tracked"],
    appliesTo: ["nursery", "school"],
  },
  {
    key: "fees",
    label: "Fee fairness: hikes & hidden charges",
    short: "Fee fairness",
    description: "Predictable annual hikes, itemised fees, no surprise charges. Rates fairness, not price.",
    low: "Frequent hikes, hidden charges",
    high: "Predictable, itemised, good value",
    keywords: ["fee", "hike", "charge", "charged", "expensive", "costly", "cost", "price", "pricing", "payment", "afford", "affordable", "value for money", "good value", "₹", "rupees", "lakh"],
    appliesTo: ["nursery", "school"],
  },
  {
    key: "safety",
    label: "Safety & hygiene: campus, CCTV, access",
    short: "Safety & hygiene",
    description: "Cleanliness, washrooms, CCTV, visitor access control, medical room.",
    low: "Unclean, weak access control",
    high: "Clean, CCTV, strict visitor control",
    keywords: ["clean", "cleaned", "cleanliness", "hygiene", "hygienic", "washroom", "toilet", "cctv", "safe", "safety", "security", "guard", "gate", "visitor", "nurse", "medical", "first aid", "sanitised", "sanitized"],
    appliesTo: ["nursery", "school"],
  },
  {
    key: "responsiveness",
    label: "School responsiveness: PTMs & accreditation",
    short: "School responsiveness",
    description: "Inspection/accreditation status, PTM quality, response to parent concerns.",
    low: "Concerns ignored, PTMs a formality",
    high: "Quick replies, useful PTMs",
    keywords: ["communication", "communicate", "respond", "response", "responsive", "reply", "replies", "email", "ptm", "app", "update", "escalation", "office", "administration", "admin", "management", "feedback", "coordinator", "accreditation", "inspection", "message"],
    appliesTo: ["nursery", "school"],
  },
] as const;

/** One legend wherever scores appear (FB-003). */
export const SCORE_LEGEND = "Scores are parent satisfaction, 1–5. Higher is always better.";

export type ParameterKey = (typeof PARAMETERS)[number]["key"];
export const PARAMETER_KEYS = PARAMETERS.map((p) => p.key) as [ParameterKey, ...ParameterKey[]];
export const DETAIL_PARAMETERS = PARAMETERS.filter((p) => p.key !== "overall");
export const DETAIL_PARAMETER_KEYS = DETAIL_PARAMETERS.map((p) => p.key);

export function parameter(key: string) {
  return PARAMETERS.find((p) => p.key === key);
}

/** A parameter aggregate is only shown publicly once it has this many ratings. */
export const MIN_RESPONSES_TO_SHOW = 3;

/** Max institutions in a side-by-side comparison. */
export const MAX_COMPARE = 3;

export const REPORT_REASONS = [
  { key: "false_information", label: "Factually incorrect" },
  { key: "defamatory", label: "Defamatory / names an individual" },
  { key: "privacy", label: "Reveals personal information" },
  { key: "offensive", label: "Abusive or offensive" },
  { key: "spam", label: "Spam / not a genuine parent" },
  { key: "other", label: "Other" },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["key"];
export const REPORT_REASON_KEYS = REPORT_REASONS.map((r) => r.key) as [
  ReportReason,
  ...ReportReason[],
];

export const SITE = {
  name: "Shala",
  tagline: "Honest, verified parent reviews of nurseries and schools in India",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

/** Bump when the privacy notice changes; stored with every consent record. */
export const POLICY_VERSION = "2026-12-v1";
