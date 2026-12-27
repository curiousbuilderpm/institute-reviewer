import { cityName, parameter, stageLabel } from "@/lib/constants";
import type { PublicReview } from "@/lib/queries";
import { ReportDialog } from "./ReportDialog";
import { MetaLine, Stars } from "./ui";

const fmt = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" });

export function ReviewCard({ r }: { r: PublicReview }) {
  return (
    <article className="card space-y-3 p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Stars value={r.overallRating} />
            <h3 className="font-semibold">{r.title}</h3>
          </div>
          <MetaLine
            items={[
              "✓ Verified Parent",
              stageLabel(r.stage),
              r.reviewerCity && cityName(r.reviewerCity),
              r.cohortYear && `${r.cohortYear} cohort`,
              r.board,
            ]}
          />
        </div>
        <span className="text-xs text-muted">{fmt.format(r.createdAt)}</span>
      </header>
      <p className="text-[15px] leading-relaxed">{r.summary}</p>
      {(r.pros || r.cons) && (
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {r.pros && (
            <div className="rounded-xl bg-brand-50/70 p-3">
              <dt className="font-semibold text-brand-800">👍 Liked</dt>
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
      {r.advice && <p className="text-sm text-muted"><strong className="text-ink">Advice to other parents:</strong> {r.advice}</p>}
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
                <dt className="shrink-0 font-medium">On {parameter(x.parameterKey)?.short} ({x.score}★):</dt>
                <dd className="text-muted">{x.comment}</dd>
              </div>
            ))}
        </dl>
      )}
      <footer className="flex items-center justify-between text-xs text-muted">
        <span>{r.wouldRecommend ? "✅ Recommends" : "❌ Does not recommend"}</span>
        <ReportDialog reviewId={r.id} />
      </footer>
      {r.reply && (
        <div className="rounded-xl border-l-4 border-brand-500 bg-canvas p-3 text-sm">
          <p className="font-semibold">Response from {r.reply.responderName}</p>
          <p className="mt-1">{r.reply.body}</p>
        </div>
      )}
    </article>
  );
}
