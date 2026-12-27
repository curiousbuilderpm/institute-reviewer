import { MIN_RESPONSES_TO_SHOW } from "./constants";

/**
 * Ranking maths, kept pure so it is unit-tested and identical on every page.
 *
 * Raw averages are unfair to small samples (one 5★ review beats forty 4.6★).
 * We use a Bayesian average: pull each institution's mean toward a prior
 * (the platform-wide mean) with weight PRIOR_WEIGHT pseudo-reviews.
 */
export const PRIOR_MEAN = 3.6;
export const PRIOR_WEIGHT = 3;

export type ParamAgg = { avg: number; count: number };

export function bayesian(avg: number, count: number, prior = PRIOR_MEAN, weight = PRIOR_WEIGHT) {
  if (!count) return prior;
  return (prior * weight + avg * count) / (weight + count);
}

/**
 * Weighted score across the parameters a parent selected.
 * Parameters with no ratings contribute the prior (neutral), so an institution
 * is never rewarded for being unrated on what you care about.
 * Returns null when nothing is rated at all.
 */
export function weightedScore(
  aggs: Partial<Record<string, ParamAgg>>,
  selected: string[],
): { score: number | null; coverage: number } {
  const keys = selected.length ? selected : ["overall"];
  let sum = 0;
  let rated = 0;
  for (const k of keys) {
    const a = aggs[k];
    if (a && a.count > 0) rated++;
    sum += bayesian(a?.avg ?? 0, a?.count ?? 0);
  }
  if (rated === 0) return { score: null, coverage: 0 };
  return { score: round1(sum / keys.length), coverage: rated / keys.length };
}

export function isShowable(a: ParamAgg | undefined): a is ParamAgg {
  return !!a && a.count >= MIN_RESPONSES_TO_SHOW;
}

export function round1(n: number) {
  return Math.round(n * 10) / 10;
}

/**
 * Pros/cons themes: a transparent keyword lexicon rather than an opaque model,
 * so moderators and parents can see why a theme was counted.
 */
export const THEMES: { key: string; label: string; words: string[] }[] = [
  { key: "teachers", label: "Teachers", words: ["teacher", "teachers", "faculty", "staff", "didi", "ma'am", "mam"] },
  { key: "activities", label: "Activities & sports", words: ["activities", "sports", "art", "music", "dance", "play", "outdoor", "field trip"] },
  { key: "communication", label: "Communication", words: ["communication", "app", "updates", "ptm", "responsive", "respond", "whatsapp group"] },
  { key: "fees", label: "Fees", words: ["fee", "fees", "hike", "expensive", "charges", "costly", "value"] },
  { key: "transport", label: "Transport", words: ["bus", "van", "transport", "pickup", "drop", "gps"] },
  { key: "infrastructure", label: "Campus & facilities", words: ["campus", "classroom", "library", "lab", "infrastructure", "playground", "building"] },
  { key: "hygiene", label: "Hygiene & safety", words: ["clean", "hygiene", "washroom", "toilet", "cctv", "safe", "safety", "security"] },
  { key: "academics", label: "Academics", words: ["academic", "academics", "curriculum", "homework", "exam", "learning", "phonics", "concepts"] },
  { key: "inclusion", label: "Inclusion & care", words: ["inclusive", "sen", "special needs", "counsellor", "shadow teacher", "caring", "patient"] },
  { key: "admissions", label: "Admissions", words: ["admission", "waitlist", "interview", "donation", "seat"] },
];

export function countThemes(texts: (string | null | undefined)[]) {
  const counts = new Map<string, number>();
  for (const t of texts) {
    if (!t) continue;
    const lower = t.toLowerCase();
    for (const theme of THEMES) {
      if (theme.words.some((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(lower))) {
        counts.set(theme.key, (counts.get(theme.key) ?? 0) + 1);
      }
    }
  }
  return THEMES.map((t) => ({ key: t.key, label: t.label, count: counts.get(t.key) ?? 0 }))
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count);
}
