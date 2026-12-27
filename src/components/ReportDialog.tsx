"use client";

import { useRef, useState, useTransition } from "react";
import { reportReview } from "@/lib/actions/reviews";
import { REPORT_REASONS } from "@/lib/constants";

/**
 * Report / Right-of-Reply intake. Two audiences:
 *  - parents: flag a review for moderation (anonymous allowed),
 *  - institutions: dispute with evidence and optionally propose a public reply.
 * Submitting never hides the review; a moderator decides.
 */
export function ReportDialog({ reviewId }: { reviewId: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<"parent" | "institution">("parent");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    start(async () => {
      const res = await reportReview({
        reviewId,
        reporterKind: kind,
        reason: f.get("reason"),
        details: f.get("details"),
        contactEmail: f.get("contactEmail") ?? "",
        replyBody: f.get("replyBody") ?? "",
        responderName: f.get("responderName") ?? "",
      });
      setResult(res.ok ? { ok: true, text: res.message ?? "Thanks." } : { ok: false, text: res.error });
    });
  }

  return (
    <>
      <button type="button" className="text-xs font-medium text-muted hover:text-ink hover:underline" onClick={() => { setResult(null); ref.current?.showModal(); }}>
        Report or respond
      </button>
      <dialog ref={ref} className="m-auto w-[min(520px,calc(100%-1.5rem))] rounded-2xl p-0 backdrop:bg-black/40">
        <form onSubmit={onSubmit} className="space-y-4 p-5">
          <div className="flex items-start justify-between">
            <h2 className="text-lg font-semibold">Report or respond to this review</h2>
            <button type="button" aria-label="Close" className="text-muted" onClick={() => ref.current?.close()}>✕</button>
          </div>
          {result?.ok ? (
            <div className="space-y-4">
              <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-900">{result.text}</p>
              <button type="button" className="btn-primary w-full" onClick={() => ref.current?.close()}>Done</button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="I am">
                {(["parent", "institution"] as const).map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={kind === k ? "chip-on justify-center" : "chip-off justify-center"}>
                    {k === "parent" ? "I'm a parent" : "I represent the school"}
                  </button>
                ))}
              </div>
              <div>
                <label className="label" htmlFor={`reason-${reviewId}`}>Reason</label>
                <select id={`reason-${reviewId}`} name="reason" className="input" required defaultValue="">
                  <option value="" disabled>Select a reason</option>
                  {REPORT_REASONS.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor={`details-${reviewId}`}>What should our moderators know?</label>
                <textarea id={`details-${reviewId}`} name="details" className="input min-h-24" required minLength={10} maxLength={1500} placeholder="Be specific. Point to facts we can verify." />
              </div>
              {kind === "institution" && (
                <div className="space-y-3 rounded-xl bg-canvas p-3">
                  <p className="text-xs text-muted">
                    Institutions can dispute a review and post one public reply. We verify your official email before
                    publishing. Verified reviews are not removed because of a dispute alone.
                  </p>
                  <input name="contactEmail" type="email" required className="input" placeholder="Official school email (not shown publicly)" />
                  <input name="responderName" className="input" placeholder="Shown as, e.g. “Principal's office”" maxLength={80} />
                  <textarea name="replyBody" className="input min-h-20" maxLength={1200} placeholder="Optional public reply (moderated)" />
                </div>
              )}
              {result && !result.ok && <p role="alert" className="text-sm text-red-700">{result.text}</p>}
              <button className="btn-primary w-full" disabled={pending}>{pending ? "Sending…" : "Submit"}</button>
            </>
          )}
        </form>
      </dialog>
    </>
  );
}
