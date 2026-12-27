import { parameter } from "./constants";

/**
 * Category-filtered feedback (FB-004).
 *
 * Given a review's public text and one parameter, return only what the parent
 * said about that topic:
 *   1. the parent's own topic comment (FB-005), which is exact, then
 *   2. sentences from the summary / liked / could-improve / advice fields that
 *      contain one of the parameter's keywords (approximate).
 *
 * Pure and dependency-free so it is unit-tested and identical everywhere.
 * Only ever pass the PUBLIC projection of a review: moderation notes and
 * auto-flags must never reach this function.
 */

export type Tone = "liked" | "improve" | "neutral";
export type SnippetSource = "comment" | "summary" | "pros" | "cons" | "advice";

export type Snippet = {
  text: string;
  tone: Tone;
  source: SnippetSource;
};

export type ReviewText = {
  summary: string;
  pros: string | null;
  cons: string | null;
  advice: string | null;
  ratings: { parameterKey: string; score: number; comment?: string | null }[];
};

export type TopicView = {
  /** Snippets in display order: the parent's topic comment first. */
  snippets: Snippet[];
  /** This review's score for the topic, if the parent rated it. */
  score: number | null;
};

const SOURCE_TONE: Record<Exclude<SnippetSource, "comment">, Tone> = {
  summary: "neutral",
  pros: "liked",
  cons: "improve",
  advice: "neutral",
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const cache = new Map<string, RegExp | null>();

/** One case-insensitive regex per parameter: whole words, optional plural. */
export function topicRegex(key: string): RegExp | null {
  if (cache.has(key)) return cache.get(key)!;
  const words = (parameter(key)?.keywords ?? []) as readonly string[];
  const re = words.length
    ? new RegExp(
        words
          .map((w) => {
            const body = escape(w).replace(/\s+/g, "[\\s-]+");
            // ₹ and similar symbols have no word boundary before them.
            const start = /^\w/.test(w) ? "\\b" : "";
            const end = /\w$/.test(w) ? "(?:s|es)?\\b" : "";
            return `${start}${body}${end}`;
          })
          .join("|"),
        "i",
      )
    : null;
  cache.set(key, re);
  return re;
}

/** Splits on sentence ends and line breaks; keeps the punctuation. */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
}

export function mentionsTopic(sentence: string, key: string): boolean {
  const re = topicRegex(key);
  return !!re && re.test(sentence);
}

function toneFromScore(score: number): Tone {
  return score >= 4 ? "liked" : score <= 2 ? "improve" : "neutral";
}

export function topicView(r: ReviewText, key: string): TopicView {
  const rating = r.ratings.find((x) => x.parameterKey === key);
  const snippets: Snippet[] = [];
  if (rating?.comment) snippets.push({ text: rating.comment, tone: toneFromScore(rating.score), source: "comment" });
  for (const source of ["pros", "cons", "summary", "advice"] as const) {
    const text = r[source];
    if (!text) continue;
    for (const sentence of splitSentences(text)) {
      if (mentionsTopic(sentence, key)) snippets.push({ text: sentence, tone: SOURCE_TONE[source], source });
    }
  }
  return { snippets, score: rating?.score ?? null };
}

/** Number of reviews with at least one comment or sentence on the topic. */
export function countTopic(reviews: ReviewText[], key: string): number {
  return reviews.filter((r) => topicView(r, key).snippets.length > 0).length;
}

/**
 * Up to `limit` snippets across several reviews (newest first), for cards and
 * the compare table: topic comments first, then a balance of liked and
 * could-improve so a card never shows only praise or only complaints when
 * both exist.
 */
export function pickSnippets<R extends ReviewText & { id: string }>(
  reviews: R[],
  key: string,
  limit = 2,
): (Snippet & { reviewId: string })[] {
  const all = reviews.flatMap((r) => topicView(r, key).snippets.map((s) => ({ ...s, reviewId: r.id })));
  const out: (Snippet & { reviewId: string })[] = [];
  const take = (pred: (s: Snippet) => boolean) => {
    const s = all.find((x) => pred(x) && !out.includes(x) && !out.some((o) => o.reviewId === x.reviewId));
    if (s && out.length < limit) out.push(s);
  };
  take((s) => s.source === "comment");
  take((s) => s.tone === "liked");
  take((s) => s.tone === "improve");
  while (out.length < limit) {
    const before = out.length;
    take(() => true);
    if (out.length === before) break;
  }
  return out;
}
