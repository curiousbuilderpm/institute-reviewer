import Link from "next/link";
import { parameter } from "@/lib/constants";
import type { Snippet } from "@/lib/snippets";

const TONE = {
  liked: { tag: "👍 Liked", cls: "bg-brand-50 text-brand-800" },
  improve: { tag: "👎 Could improve", cls: "bg-amber-50 text-amber-900" },
  neutral: { tag: "💬 Said", cls: "bg-canvas text-ink" },
} as const;

/** One quoted sentence with its sentiment tag (FB-004). */
export function SnippetLine({ s, topicShort, href }: { s: Snippet; topicShort?: string; href?: string }) {
  const tone = TONE[s.tone];
  const body = <span className="text-ink">“{s.text}”</span>;
  return (
    <li className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
      <span className={`badge shrink-0 self-start ${tone.cls}`}>
        {tone.tag}
        {s.source === "comment" && topicShort ? ` · on ${topicShort}` : ""}
      </span>
      {href ? (
        <Link href={href} className="hover:underline">
          {body}
        </Link>
      ) : (
        body
      )}
    </li>
  );
}

/** "What parents say about Fee fairness" block for cards. */
export function TopicSnippetsBox({
  topicKey,
  snippets,
  slug,
}: {
  topicKey: string;
  snippets: (Snippet & { reviewId: string })[];
  slug: string;
}) {
  const p = parameter(topicKey);
  const short = p?.short ?? topicKey;
  return (
    <div className="rounded-xl border border-line bg-canvas/60 p-3 text-sm">
      <p className="mb-2 text-xs font-semibold text-muted">What parents say about {short}</p>
      {snippets.length ? (
        <ul className="space-y-2">
          {snippets.map((s, i) => (
            <SnippetLine key={i} s={s} topicShort={short} href={`/schools/${slug}?about=${topicKey}#r-${s.reviewId}`} />
          ))}
        </ul>
      ) : (
        <p className="text-muted">No parent has commented on {short.toLowerCase()} yet.</p>
      )}
      <Link href={`/schools/${slug}?about=${topicKey}`} className="mt-2 inline-block text-xs font-medium text-brand-700 hover:underline">
        All comments on {short} →
      </Link>
    </div>
  );
}
