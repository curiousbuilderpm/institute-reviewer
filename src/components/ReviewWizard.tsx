"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { submitReview } from "@/lib/actions/reviews";
import { BOARDS, CITIES, DETAIL_PARAMETERS, SCORE_LEGEND, STAGES, cityName } from "@/lib/constants";
import { ScaleAnchors } from "./ui";

type Opt = { id: string; name: string; slug: string; city: string; locality: string; type: string; boards: string[] };

type Draft = {
  institutionId: string;
  overallRating: number;
  wouldRecommend: boolean | null;
  stage: string;
  cohortYear: string;
  board: string;
  title: string;
  summary: string;
  params: string[];
  ratings: Record<string, number>;
  comments: Record<string, string>;
  pros: string;
  cons: string;
  advice: string;
  reviewerCity: string;
};

const DRAFT_KEY = "shala_review_draft";
const STEPS = ["School", "Basics", "Parameters", "Details", "Submit"] as const;
const empty: Draft = {
  institutionId: "",
  overallRating: 0,
  wouldRecommend: null,
  stage: "",
  cohortYear: "",
  board: "",
  title: "",
  summary: "",
  params: [],
  ratings: {},
  comments: {},
  pros: "",
  cons: "",
  advice: "",
  reviewerCity: "",
};

function loadDraft(presetId?: string): Draft {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Draft | null;
    if (d && (!presetId || d.institutionId === presetId)) return { ...empty, ...d };
  } catch {}
  return { ...empty, institutionId: presetId ?? "" };
}

const noop = () => () => {};
/** Render only on the client: the draft lives in localStorage. */
export function ReviewWizard(props: { options: Opt[]; presetSlug?: string; signedIn: boolean; userCity?: string | null }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  if (!mounted) return <div className="card h-96 animate-pulse" aria-busy />;
  return <Wizard {...props} />;
}

function Wizard({ options, presetSlug, signedIn, userCity }: { options: Opt[]; presetSlug?: string; signedIn: boolean; userCity?: string | null }) {
  const preset = options.find((o) => o.slug === presetSlug);
  const [d, setD] = useState<Draft>(() => {
    const draft = loadDraft(preset?.id);
    return { ...draft, board: draft.board || preset?.boards[0] || "", reviewerCity: draft.reviewerCity || userCity || "" };
  });
  const [step, setStep] = useState(preset || d.institutionId ? 1 : 0);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [attest, setAttest] = useState({ genuine: false, noNames: false });
  const [pending, start] = useTransition();
  const router = useRouter();

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  }, [d]);

  const inst = options.find((o) => o.id === d.institutionId);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const stages = STAGES.filter((s) => !inst || (s.for as readonly string[]).includes(inst.type));
  const filtered = useMemo(() => {
    const f = filter.toLowerCase();
    return options.filter((o) => !f || `${o.name} ${o.locality} ${o.city}`.toLowerCase().includes(f)).slice(0, 30);
  }, [filter, options]);

  function validate(s: number): string | null {
    if (s === 0 && !d.institutionId) return "Pick the nursery or school you're reviewing.";
    if (s === 1) {
      if (!d.overallRating) return "Give an overall rating.";
      if (d.wouldRecommend === null) return "Tell us whether you'd recommend it.";
      if (!d.stage) return "Pick your child's stage.";
      if (d.title.trim().length < 5) return "Add a short headline (5+ characters).";
      if (d.summary.trim().length < 20) return "Write a summary of at least 20 characters.";
    }
    if (s === 2 && d.params.some((p) => !d.ratings[p])) return "Rate each parameter you selected, or deselect it.";
    return null;
  }

  function next() {
    const e = validate(step);
    setError(e);
    if (!e) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function submit() {
    setError(null);
    start(async () => {
      const res = await submitReview({
        institutionId: d.institutionId,
        overallRating: d.overallRating,
        wouldRecommend: !!d.wouldRecommend,
        stage: d.stage,
        cohortYear: d.cohortYear ? Number(d.cohortYear) : undefined,
        board: d.board || undefined,
        title: d.title,
        summary: d.summary,
        ratings: Object.fromEntries(d.params.map((p) => [p, d.ratings[p]])),
        ratingComments: Object.fromEntries(d.params.filter((p) => d.comments[p]?.trim()).map((p) => [p, d.comments[p].trim()])),
        pros: d.pros,
        cons: d.cons,
        advice: d.advice,
        reviewerCity: d.reviewerCity || undefined,
        attestGenuine: attest.genuine,
        attestNoNames: attest.noNames,
      });
      if (res.ok) {
        localStorage.removeItem(DRAFT_KEY);
        router.push(`/me?submitted=1${res.message?.includes("removed") ? "&redacted=1" : ""}`);
      } else if (res.error === "AUTH_REQUIRED") {
        router.push(`/login?next=${encodeURIComponent(`/reviews/new${inst ? `?institution=${inst.slug}` : ""}`)}`);
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <div className="card overflow-hidden">
      {/* Segmented progress (Duolingo): one bar per step, filled up to where you are. */}
      <div className="border-b border-line px-5 pt-4 pb-3 sm:px-6">
        <p className="flex items-baseline justify-between gap-2 text-xs">
          <span className="font-semibold text-brand-800">
            Step {step + 1} of {STEPS.length} · {STEPS[step]}
          </span>
          <span className="text-muted">{step === STEPS.length - 1 ? "Last step" : `${STEPS.length - step - 1} to go`}</span>
        </p>
        <ol className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${STEPS.length}, minmax(0, 1fr))` }} aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} className="min-w-0" aria-current={i === step ? "step" : undefined}>
              <span
                aria-hidden
                className={`block h-2 rounded-full transition-colors duration-300 ${i <= step ? "bg-brand-600" : "bg-line"}`}
              />
              <span
                className={`sr-only sm:not-sr-only sm:mt-1.5 sm:block sm:truncate sm:text-[11px] ${i === step ? "font-semibold text-ink" : i < step ? "text-brand-700" : "text-muted"}`}
              >
                {s}
                {i < step && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {inst && step > 0 && (
          <div className="flex items-center justify-between rounded-xl bg-canvas px-3 py-2 text-sm">
            <span>Reviewing <strong>{inst.name}</strong> · {inst.locality}, {cityName(inst.city)}</span>
            <button className="text-brand-700 underline" onClick={() => setStep(0)}>Change</button>
          </div>
        )}

        {step === 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Which nursery or school?</h2>
            <input className="input" placeholder="Search by name or locality" value={filter} onChange={(e) => setFilter(e.target.value)} autoFocus />
            <ul className="max-h-80 divide-y divide-line overflow-y-auto rounded-xl border border-line">
              {filtered.map((o) => (
                <li key={o.id}>
                  <button
                    className={`w-full px-3 py-2.5 text-left text-sm hover:bg-brand-50 ${o.id === d.institutionId ? "bg-brand-50 font-semibold" : ""}`}
                    onClick={() => {
                      setD((p) => ({ ...p, institutionId: o.id, stage: "", board: o.boards[0] ?? "" }));
                      setStep(1);
                      setError(null);
                    }}
                  >
                    {o.name}
                    <span className="block text-xs font-normal text-muted">{o.locality}, {cityName(o.city)} · {o.boards.join(" / ")}</span>
                  </button>
                </li>
              ))}
              {!filtered.length && <li className="p-3 text-sm text-muted">No match. V1 covers 5 cities; new listings are added on request.</li>}
            </ul>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <p className="label">Overall rating <span className="text-red-600">*</span></p>
              <StarInput value={d.overallRating} onChange={(v) => set("overallRating", v)} label="Overall rating" size="lg" />
            </div>
            <div>
              <p className="label">Would you recommend it to a friend? <span className="text-red-600">*</span></p>
              <div className="flex gap-2">
                {[true, false].map((v) => (
                  <button key={String(v)} type="button" aria-pressed={d.wouldRecommend === v} onClick={() => set("wouldRecommend", v)} className={d.wouldRecommend === v ? "chip-on" : "chip-off"}>
                    {v ? "👍 Yes" : "👎 No"}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="stage">Child&apos;s stage <span className="text-red-600">*</span></label>
                <select id="stage" className="input" value={d.stage} onChange={(e) => set("stage", e.target.value)}>
                  <option value="">Select</option>
                  {stages.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="cohort">Year (optional)</label>
                <select id="cohort" className="input" value={d.cohortYear} onChange={(e) => set("cohortYear", e.target.value)}>
                  <option value="">Prefer not to say</option>
                  {Array.from({ length: 8 }, (_, i) => new Date().getFullYear() - i).map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="board">Board</label>
                <select id="board" className="input" value={d.board} onChange={(e) => set("board", e.target.value)}>
                  <option value="">—</option>
                  {(inst?.boards.length ? inst.boards : BOARDS).map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="title">Headline <span className="text-red-600">*</span></label>
              <input id="title" className="input" maxLength={90} value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Caring teachers, but fee hikes every year" />
            </div>
            <div>
              <label className="label" htmlFor="summary">Your experience in short <span className="text-red-600">*</span></label>
              <textarea id="summary" className="input min-h-28" maxLength={600} value={d.summary} onChange={(e) => set("summary", e.target.value)} placeholder="What would you tell a first-time parent considering this school?" />
              <p className="mt-1 text-right text-xs text-muted">{d.summary.trim().length}/600 · min 20</p>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">Rate what you actually know about</h2>
              <p className="text-sm text-muted">Optional. Pick any parameters you have first-hand experience of — skip the rest. Honest gaps are better than guesses.</p>
              <p className="mt-1 text-xs text-muted">{SCORE_LEGEND} For Fee fairness, rate how fair and predictable the fees are, not whether they are high or low.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {DETAIL_PARAMETERS.map((p) => {
                const on = d.params.includes(p.key);
                return (
                  <button key={p.key} type="button" aria-pressed={on} className={on ? "chip-on" : "chip-off"} onClick={() => set("params", on ? d.params.filter((x) => x !== p.key) : [...d.params, p.key])}>
                    {on ? "✓ " : "+ "}{p.short}
                  </button>
                );
              })}
            </div>
            <div className="space-y-3">
              {DETAIL_PARAMETERS.filter((p) => d.params.includes(p.key)).map((p) => (
                <div key={p.key} className="space-y-2 rounded-xl border border-line p-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold">{p.short}</p>
                      <p className="text-xs text-muted">{p.description}</p>
                      <ScaleAnchors paramKey={p.key} className="mt-1 text-ink/70" />
                    </div>
                    <StarInput value={d.ratings[p.key] ?? 0} onChange={(v) => set("ratings", { ...d.ratings, [p.key]: v })} label={p.short} />
                  </div>
                  <div>
                    <label className="sr-only" htmlFor={`c-${p.key}`}>Comment on {p.short} (optional)</label>
                    <input
                      id={`c-${p.key}`}
                      className="input py-2 text-sm"
                      maxLength={280}
                      value={d.comments[p.key] ?? ""}
                      onChange={(e) => set("comments", { ...d.comments, [p.key]: e.target.value })}
                      placeholder={`Anything to add about ${p.short}? (optional)`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">A little more detail (optional)</h2>
            {[
              ["pros", "What did you like?", "Teachers, activities, communication…", 800],
              ["cons", "What could be better?", "Fees, transport, class size…", 800],
              ["advice", "Advice for parents considering it", "What to ask at the admission visit…", 500],
            ].map(([k, l, ph, max]) => (
              <div key={k as string}>
                <label className="label" htmlFor={k as string}>{l}</label>
                <textarea id={k as string} className="input min-h-20" maxLength={max as number} placeholder={ph as string} value={d[k as "pros"]} onChange={(e) => set(k as "pros", e.target.value)} />
              </div>
            ))}
            <div>
              <label className="label" htmlFor="rcity">Show my city as</label>
              <select id="rcity" className="input" value={d.reviewerCity} onChange={(e) => set("reviewerCity", e.target.value)}>
                <option value="">Same as the school&apos;s city</option>
                {CITIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
            </div>
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              Please don&apos;t name teachers, staff or children, or include phone numbers. Our checks remove personal details automatically and route allegations to a human moderator.
            </p>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Check & submit</h2>
            <div className="rounded-xl bg-canvas p-4 text-sm">
              <p className="font-semibold">{d.title || "(no headline)"} · {d.overallRating}★</p>
              <p className="mt-1">{d.summary}</p>
              <p className="mt-2 text-xs text-muted">
                Will appear as: <strong>✓ Verified Parent · {STAGES.find((s) => s.key === d.stage)?.label} · {cityName(d.reviewerCity || inst?.city || "")}{d.cohortYear ? ` · ${d.cohortYear} cohort` : ""}</strong>
              </p>
              {d.params.length > 0 && <p className="mt-1 text-xs text-muted">{d.params.length} detailed parameter rating{d.params.length > 1 ? "s" : ""}</p>}
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1 size-4 accent-brand-700" checked={attest.genuine} onChange={(e) => setAttest((a) => ({ ...a, genuine: e.target.checked }))} />
              This is my own genuine experience as a parent/guardian, and I have no business relationship with this institution.
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1 size-4 accent-brand-700" checked={attest.noNames} onChange={(e) => setAttest((a) => ({ ...a, noNames: e.target.checked }))} />
              I haven&apos;t named individual staff or children, and I consent to this review being published anonymously after moderation.
            </label>
            {!signedIn && (
              <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm">
                <p className="font-semibold text-brand-900">One last step: verify your phone</p>
                <p className="mt-1 text-brand-900/80">Your draft is saved on this device. After a one-time code you&apos;ll come straight back here to submit.</p>
                <Link href={`/login?next=${encodeURIComponent(`/reviews/new${inst ? `?institution=${inst.slug}` : ""}`)}`} className="btn-primary mt-3">Verify phone to submit</Link>
              </div>
            )}
          </div>
        )}

        {error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}

        <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
          <button className="btn-ghost" disabled={step === 0} onClick={() => { setError(null); setStep((s) => Math.max(0, s - 1)); }}>← Back</button>
          {step < STEPS.length - 1 ? (
            step > 0 && <button className="btn-primary" onClick={next}>Continue →</button>
          ) : (
            <button className="btn-primary" disabled={!signedIn || pending || !attest.genuine || !attest.noNames} onClick={submit}>
              {pending ? "Submitting…" : "Submit for moderation"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function StarInput({ value, onChange, label, size = "md" }: { value: number; onChange: (v: number) => void; label: string; size?: "md" | "lg" }) {
  const words = ["", "Poor", "Below average", "Okay", "Good", "Excellent"];
  return (
    <div className="flex items-center gap-2" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(n)}
          className={`${size === "lg" ? "text-4xl" : "text-2xl"} leading-none transition ${n <= value ? "text-accent-500" : "text-line hover:text-accent-400"}`}
        >
          ★
        </button>
      ))}
      <span className="ml-1 w-24 text-sm text-muted">{words[value]}</span>
    </div>
  );
}
