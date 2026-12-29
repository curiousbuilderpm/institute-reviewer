import { cityName, parameter, stageLabel } from "@/lib/constants";
import type { PublicReview } from "@/lib/queries";
import { topicView } from "@/lib/snippets";
import { ReportDialog } from "./ReportDialog";
import { SnippetLine } from "./TopicSnippets";
import { MetaLine, Stars, StatusBadge } from "./ui";

const fmt = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" });

/**
 * A public review. With `topic` set (FB-004), the card shows only what the
 * parent said about that category, with the full review one tap away.
 */
export function ReviewCard({ r, topic }: { r: PublicReview; topic?: string }) {
  const view = topic ? topicView(r, topic) : null;
  const short = topic ? (parameter(topic)?.short ?? topic) : "";
  return (
    <article id={`r-${r.id}`} className="card scroll-mt-24 space-y-3 p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Stars value={r.overallRating} />
            <h3 className="font-semibold">{r.title}</h3>
          </div>
          <MetaLine
            items={[
              <StatusBadge key="v" tone="positive">Verified Parent</StatusBadge>,
              stageLabel(r.stage),
              r.reviewerCity && cityName(r.reviewerCity),
              r.cohortYear && `${r.cohortYear} cohort`,
              r.board,
            ]}
          />
        </div>
        <span className="text-muted text-xs">{fmt.format(r.createdAt)}</span>
      </header>
      {view ? (
        <>
          <div className="space-y-2 text-sm">
            {view.snippets.length > 0 ? (
              <ul className="space-y-2">
                {view.snippets.map((x, i) => (
                  <SnippetLine key={i} s={x} topicShort={short} />
                ))}
              </ul>
            ) : (
              <p className="text-muted">No comment on this topic.</p>
            )}
            {view.score !== null && (
              <p className="text-muted text-xs">
                Rated {short}: <strong className="text-ink">{view.score}★</strong>
              </p>
            )}
          </div>
          <details className="group text-sm">
            <summary className="text-brand-700 cursor-pointer font-medium hover:underline">
              <span className="group-open:hidden">Read full review</span>
              <span className="hidden group-open:inline">Hide full review</span>
            </summary>
            <div className="mt-3 space-y-3">
              <FullReview r={r} />
            </div>
          </details>
        </>
      ) : (
        <FullReview r={r} />
      )}
      <footer className="text-muted flex items-center justify-between text-xs">
        <span>{r.wouldRecommend ? "✅ Recommends" : "❌ Does not recommend"}</span>
        <ReportDialog reviewId={r.id} />
      </footer>
      {r.reply && (
        <div className="border-brand-500 bg-canvas rounded-xl border-l-4 p-3 text-sm">
          <p className="font-semibold">Response from {r.reply.responderName}</p>
          <p className="mt-1">{r.reply.body}</p>
        </div>
      )}
    </article>
  );
}

function FullReview({ r }: { r: PublicReview }) {
  return (
    <>
      <p className="text-[15px] leading-relaxed">{r.summary}</p>
      {(r.pros || r.cons) && (
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {r.pros && (
            <div className="bg-brand-50/70 rounded-xl p-3">
              <dt className="text-brand-800 font-semibold">👍 Liked</dt>
              <dd className="mt-1">{r.pros}</dd>
            </div>
          )}
          {r.cons && (
            <div className="rounded-xl bg-amber-50 p-3">
              <dt className="font-semibold text-amber-900">👎 Could improve</dt>
              <dd className="mt-1">{r.cons}</dd>
            </div>
          )}
        </dl>
      )}
      {r.advice && (
        <p className="text-muted text-sm">
          <strong className="text-ink">Advice to other parents:</strong> {r.advice}
        </p>
      )}
      {r.ratings.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {r.ratings.map((x) => (
            <li key={x.parameterKey} className="badge bg-canvas text-ink">
              {parameter(x.parameterKey)?.short} {x.score}★
            </li>
          ))}
        </ul>
      )}
      {r.ratings.some((x) => x.comment) && (
        <dl className="space-y-1.5 text-sm">
          {r.ratings
            .filter((x) => x.comment)
            .map((x) => (
              <div key={x.parameterKey} className="flex gap-2">
                <dt className="shrink-0 font-medium">
                  On {parameter(x.parameterKey)?.short} ({x.score}★):
                </dt>
                <dd className="text-muted">{x.comment}</dd>
              </div>
            ))}
        </dl>
      )}
    </>
  );
}
