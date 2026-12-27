/**
 * Automated pre-moderation. Runs server-side on every review, report and reply
 * BEFORE anything is stored. Two outputs:
 *   1. `text` — the input with PII redacted (we never store a parent's phone
 *      number someone typed into a review).
 *   2. `flags` — reasons to route the item to the "flagged" lane of the
 *      moderation queue for priority human review.
 * Nothing here auto-publishes or auto-deletes: a human moderator decides.
 */

export type AutoFlags = { pii: string[]; profanity: string[]; risk: string[] };

const PII_PATTERNS: { kind: string; re: RegExp }[] = [
  { kind: "email", re: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi },
  // Aadhaar: 12 digits, optionally grouped 4-4-4 (checked before phone so it wins).
  { kind: "aadhaar", re: /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  // Indian mobile with optional +91 / 0 prefix, tolerant of spaces/dashes.
  { kind: "phone", re: /(?:\+?91[\s-]?|\b0)?\b[6-9]\d{4}[\s-]?\d{5}\b/g },
  { kind: "pan", re: /\b[A-Z]{5}\d{4}[A-Z]\b/g },
  { kind: "url", re: /\bhttps?:\/\/\S+|\bwww\.\S+/gi },
];

// Deliberately short, high-precision list (EN + common Hindi transliterations).
// Production: replace with a maintained multilingual list or a classifier.
const PROFANITY = [
  "fuck",
  "fucking",
  "shit",
  "bitch",
  "bastard",
  "asshole",
  "chutiya",
  "madarchod",
  "bhenchod",
  "behenchod",
  "bhosdike",
  "harami",
  "randi",
  "gaandu",
];

// Allegations that carry defamation risk: not blocked, but a human must look.
const RISK_TERMS = [
  "fraud",
  "scam",
  "cheat",
  "molest",
  "abuse",
  "harass",
  "beat",
  "slapped",
  "criminal",
  "bribe",
  "donation",
  "capitation",
  "police",
  "fir",
  "lawsuit",
];

// "Mr Sharma", "Mrs. Iyer", "teacher named Priya", "principal Rao" → names an individual.
const NAMED_PERSON_RE =
  /\b(?:[Mm]rs?|[Mm]s|[Mm]iss|[Dd]r|[Ss]ir|[Mm]adam)\.?\s+[A-Z][a-z]+|\b(?:[Tt]eacher|[Pp]rincipal|[Cc]oordinator|[Dd]river|[Aa]yah|[Mm]aid|[Ss]taff)\s+(?:named\s+)?[A-Z][a-z]{2,}/g;

export function redactPii(input: string): { text: string; found: string[] } {
  let text = input;
  const found = new Set<string>();
  for (const { kind, re } of PII_PATTERNS) {
    text = text.replace(re, () => {
      found.add(kind);
      return `[${kind} removed]`;
    });
  }
  return { text, found: [...found] };
}

function wordsMatching(text: string, list: string[]): string[] {
  const lower = text.toLowerCase();
  return list.filter((w) => new RegExp(`\\b${w}\\b`, "i").test(lower));
}

export function maskProfanity(input: string): string {
  return PROFANITY.reduce(
    (acc, w) => acc.replace(new RegExp(`\\b${w}\\b`, "gi"), (m) => m[0] + "*".repeat(m.length - 1)),
    input,
  );
}

/** Screen a set of named text fields. Returns redacted fields + aggregated flags. */
export function screen<T extends Record<string, string | null | undefined>>(
  fields: T,
): { fields: T; flags: AutoFlags; needsPriorityReview: boolean } {
  const flags: AutoFlags = { pii: [], profanity: [], risk: [] };
  const out = { ...fields };
  for (const [k, v] of Object.entries(fields)) {
    if (!v) continue;
    const { text, found } = redactPii(v);
    flags.pii.push(...found);
    flags.profanity.push(...wordsMatching(text, PROFANITY));
    flags.risk.push(...wordsMatching(text, RISK_TERMS));
    if (NAMED_PERSON_RE.test(text)) flags.risk.push("names-individual");
    NAMED_PERSON_RE.lastIndex = 0;
    (out as Record<string, string>)[k] = maskProfanity(text);
  }
  flags.pii = [...new Set(flags.pii)];
  flags.profanity = [...new Set(flags.profanity)];
  flags.risk = [...new Set(flags.risk)];
  const needsPriorityReview = flags.pii.length + flags.profanity.length + flags.risk.length > 0;
  return { fields: out, flags, needsPriorityReview };
}

// Throwaway inbox providers. Production: use a maintained list (e.g. disposable-email-domains).
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "10minutemail.com",
  "guerrillamail.com",
  "guerrillamail.info",
  "sharklasers.com",
  "tempmail.com",
  "temp-mail.org",
  "tempmail.dev",
  "yopmail.com",
  "trashmail.com",
  "getnada.com",
  "dispostable.com",
  "maildrop.cc",
  "throwawaymail.com",
  "fakeinbox.com",
  "mintemail.com",
  "mohmal.com",
  "emailondeck.com",
]);

export function isDisposableEmail(email: string): boolean {
  const domain = email.split("@")[1]?.toLowerCase().trim();
  if (!domain) return false;
  return [...DISPOSABLE_DOMAINS].some((d) => domain === d || domain.endsWith("." + d));
}
