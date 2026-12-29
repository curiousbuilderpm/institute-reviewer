import Link from "next/link";
import type { ReactNode } from "react";
import { feeBandLabel, INSTITUTION_TYPE_LABEL, MIN_RESPONSES_TO_SHOW, parameter, SCORE_LEGEND, type InstitutionType } from "@/lib/constants";
import type { ParamAgg } from "@/lib/scoring";
import { SpotArt, type ArtKind } from "./illustrations";

/**
 * Semantic tones (Linear pattern): each hue carries one meaning everywhere.
 * positive = good / verified, info = checked fact, caution = needs attention,
 * critical = rejected / removed, neutral = plain category, brand = Shala's own UI.
 */
export type Tone = "positive" | "info" | "caution" | "critical" | "neutral" | "brand";

export const TONE_CLASS: Record<Tone, string> = {
  positive: "bg-positive-50 text-positive-700 ring-positive-100",
  info: "bg-info-50 text-info-700 ring-info-100",
  caution: "bg-caution-50 text-caution-700 ring-caution-100",
  critical: "bg-critical-50 text-critical-700 ring-critical-100",
  neutral: "bg-canvas text-ink/80 ring-line",
  brand: "bg-brand-50 text-brand-800 ring-brand-100",
};

/** Parent-satisfaction score to tone: 4.0+ strong, 3.3–3.9 fine, below 3.3 worth a look. */
export function scoreTone(score: number): Tone {
  return score >= 4 ? "positive" : score >= 3.3 ? "neutral" : "caution";
}

const BAR_CLASS: Record<Tone, string> = {
  positive: "bg-positive-600",
  neutral: "bg-brand-500",
  caution: "bg-caution-600",
  info: "bg-info-600",
  critical: "bg-critical-600",
  brand: "bg-brand-600",
};

/** Status badge with a leading dot (Linear). */
export function StatusBadge({ tone, children, title, dot = true }: { tone: Tone; children: ReactNode; title?: string; dot?: boolean }) {
  return (
    <span className={`badge ring-1 ring-inset ${TONE_CLASS[tone]}`} title={title}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function Stars({ value, size = "sm" }: { value: number; size?: "sm" | "md" | "lg" }) {
  const px = size === "lg" ? "size-6" : size === "md" ? "size-5" : "size-4";
  return (
    <span className="inline-flex items-center" role="img" aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <svg key={i} viewBox="0 0 20 20" className={px} aria-hidden>
            <defs>
              <linearGradient id={`g${i}-${Math.round(fill * 100)}`}>
                <stop offset={`${fill * 100}%`} stopColor="#f29d1f" />
                <stop offset={`${fill * 100}%`} stopColor="#e4e7ee" />
              </linearGradient>
            </defs>
            <path
              fill={`url(#g${i}-${Math.round(fill * 100)})`}
              d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z"
            />
          </svg>
        );
      })}
    </span>
  );
}

export function ScorePill({ score, label }: { score: number | null; label?: string }) {
  if (score === null) return <StatusBadge tone="neutral" dot={false}>No ratings yet</StatusBadge>;
  return (
    <span className={`inline-flex items-baseline gap-1 rounded-lg px-2 py-1 text-sm font-bold tabular-nums ring-1 ring-inset ${TONE_CLASS[scoreTone(score)]}`}>
      {score.toFixed(1)}
      {label && <span className="text-[11px] font-medium opacity-80">{label}</span>}
    </span>
  );
}

/**
 * One parameter's aggregate. The label opens to show what 1★ and 5★ mean
 * (FB-003) on tap, and as a tooltip on hover. `note` carries a fact shown
 * beside the opinion, e.g. the fee band next to Fee fairness.
 */
export function ParamBar({
  paramKey,
  label,
  agg,
  highlight,
  note,
}: {
  paramKey: string;
  label?: string;
  agg?: ParamAgg;
  highlight?: boolean;
  note?: string | null;
}) {
  const p = parameter(paramKey);
  const enough = !!agg && agg.count >= MIN_RESPONSES_TO_SHOW;
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 ${highlight ? "font-semibold" : ""}`}>
      <details className="group min-w-0 text-sm">
        <summary className="cursor-pointer list-none" title={p ? `1★ ${p.low} · 5★ ${p.high}` : undefined}>
          <span>{label ?? p?.short ?? paramKey}</span>
          {note && <span className="ml-1.5 text-xs font-normal text-muted">{note}</span>}
          <span aria-hidden className="ml-1 text-xs font-normal text-muted group-open:text-brand-700">ⓘ</span>
        </summary>
        {p && <ScaleAnchors paramKey={paramKey} className="mt-1" />}
      </details>
      <span className="text-sm tabular-nums">
        {enough ? agg!.avg.toFixed(1) : <span className="text-xs font-normal text-muted">{agg?.count ?? 0}/{MIN_RESPONSES_TO_SHOW} ratings</span>}
      </span>
      <div className="col-span-2 h-2 overflow-hidden rounded-full bg-canvas">
        {enough && (
          <div
            className={`h-full rounded-full ${BAR_CLASS[scoreTone(agg!.avg)]} ${highlight ? "" : "opacity-80"}`}
            style={{ width: `${(agg!.avg / 5) * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}

/** "1★ Frequent hikes, hidden charges · 5★ Predictable, itemised, good value" */
export function ScaleAnchors({ paramKey, className = "" }: { paramKey: string; className?: string }) {
  const p = parameter(paramKey);
  if (!p) return null;
  return (
    <p className={`text-xs font-normal text-muted ${className}`}>
      <span>1★ {p.low}</span>
      <span aria-hidden> · </span>
      <span>5★ {p.high}</span>
    </p>
  );
}

export function ScoreLegend({ className = "" }: { className?: string }) {
  return (
    <p className={`flex items-center gap-1.5 text-xs text-muted ${className}`}>
      <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded-full bg-brand-100 text-[10px] font-bold text-brand-800">i</span>
      {SCORE_LEGEND}
    </p>
  );
}

/** What the score colours mean, shown wherever scores are explained. */
export function ToneLegend({ className = "" }: { className?: string }) {
  return (
    <p className={`flex flex-wrap items-center gap-2 text-xs ${className}`}>
      <StatusBadge tone="positive" dot={false}>4.0+ strong</StatusBadge>
      <StatusBadge tone="neutral" dot={false}>3.3–3.9 fine</StatusBadge>
      <StatusBadge tone="caution" dot={false}>below 3.3 worth a closer look</StatusBadge>
    </p>
  );
}

/** Fee band shown beside Fee fairness, so the opinion sits next to the fact. */
export function feeNote(paramKey: string, feeBand: string) {
  return paramKey === "fees" ? `(fee ${feeBandLabel(feeBand).replace(" / yr", "/yr")})` : null;
}

export function VerificationBadge({ status }: { status: string }) {
  if (status === "claimed")
    return <StatusBadge tone="positive" title="Institution verified and manages this profile">Claimed</StatusBadge>;
  if (status === "verified")
    return <StatusBadge tone="info" title="Details checked by Shala">Verified listing</StatusBadge>;
  return null;
}

export function TypeBadge({ type }: { type: string }) {
  return (
    <StatusBadge tone="neutral" dot={false}>
      <span aria-hidden>{type === "nursery" ? "🧸" : "🎒"}</span>
      {INSTITUTION_TYPE_LABEL[type as InstitutionType] ?? type}
    </StatusBadge>
  );
}

/** Progress (Duolingo): a rounded track with a filled bar. */
export function ProgressBar({
  value,
  max = 1,
  label,
  tone = "brand",
  className = "",
  size = "md",
}: {
  value: number;
  max?: number;
  label: string;
  tone?: Tone;
  className?: string;
  size?: "sm" | "md";
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={`overflow-hidden rounded-full bg-line/70 ${size === "sm" ? "h-1.5" : "h-2.5"} ${className}`}
    >
      <div className={`h-full rounded-full transition-[width] duration-500 ${BAR_CLASS[tone]}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Circular progress for completeness (profile strength, rating coverage). */
export function ProgressRing({ value, max = 1, label, size = 44 }: { value: number; max?: number; label: string; size?: number }) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <span role="img" aria-label={label} className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="22" cy="22" r={r} fill="none" stroke="var(--color-line)" strokeWidth="5" />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke={pct >= 1 ? "var(--color-positive-600)" : "var(--color-brand-500)"}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
        />
      </svg>
      <span className="text-[11px] font-bold tabular-nums">{Math.round(pct * 100)}%</span>
    </span>
  );
}

/** Notion-style toggle block: chevron, title, optional trailing meta; content shows when open. */
export function Toggle({
  title,
  meta,
  children,
  open,
  className = "",
}: {
  title: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  open?: boolean;
  className?: string;
}) {
  return (
    <details className={`toggle group ${className}`} open={open}>
      <summary className="flex items-center gap-2 rounded-lg py-1.5 text-sm hover:bg-canvas">
        <svg viewBox="0 0 20 20" className="toggle-chev size-4 shrink-0 text-muted" aria-hidden>
          <path d="m8 5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="min-w-0 flex-1">{title}</span>
        {meta}
      </summary>
      <div className="pt-1 pb-2 pl-6">{children}</div>
    </details>
  );
}

const COVERS = {
  nursery: [
    ["#fde4ee", "#fdebc8"],
    ["#fdebc8", "#d5f4ec"],
    ["#ffe7d6", "#fde4ee"],
  ],
  school: [
    ["#d5f4ec", "#d1e9ff"],
    ["#d1e9ff", "#e0e7ff"],
    ["#e0e7ff", "#d5f4ec"],
  ],
} as const;

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * Card cover (Airbnb card image slot). We have no photos and never fake them:
 * a soft generated pattern per institution, with the initials as the mark.
 */
export function InstitutionCover({
  slug,
  name,
  type,
  className = "h-28",
  initials: showInitials = true,
  children,
}: {
  slug: string;
  name: string;
  type: string;
  className?: string;
  /** Off where the name is printed right below the cover. */
  initials?: boolean;
  children?: ReactNode;
}) {
  const set = type === "nursery" ? COVERS.nursery : COVERS.school;
  const h = hash(slug);
  const [a, b] = set[h % set.length];
  const initials = name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  const rot = (h % 4) * 90;
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
      <svg aria-hidden className="absolute inset-0 size-full opacity-60" preserveAspectRatio="xMidYMid slice" viewBox="0 0 200 100">
        <g transform={`rotate(${rot} 100 50)`} fill="white" fillOpacity="0.55">
          {type === "nursery" ? (
            <>
              <circle cx="30" cy="20" r="14" />
              <circle cx="170" cy="80" r="22" />
              <rect x="120" y="8" width="22" height="22" rx="6" />
              <path d="M60 90l14-24 14 24z" />
            </>
          ) : (
            <>
              <rect x="14" y="60" width="40" height="40" rx="4" />
              <path d="M140 40l30-22 30 22v60h-60z" />
              <circle cx="96" cy="18" r="10" />
            </>
          )}
        </g>
      </svg>
      {showInitials && (
        <span aria-hidden className="absolute bottom-2 left-3 text-2xl font-black tracking-tight text-ink/15">
          {initials}
        </span>
      )}
      {children}
    </div>
  );
}

/**
 * A wrapping "a · b · c" line. Each item carries its own leading dot, and the
 * wrapper clips the dot of whichever item starts a line, so a wrapped line
 * never begins with a separator.
 */
export function MetaLine({
  items,
  className = "text-sm text-muted",
}: {
  items: ReactNode[];
  className?: string;
}) {
  const shown = items.filter((t) => t !== null && t !== undefined && t !== false && t !== "");
  return (
    <div className={`overflow-hidden ${className}`}>
      <p className="-ml-4 flex flex-wrap items-center gap-y-1">
        {shown.map((t, i) => (
          <span
            key={i}
            className="relative inline-flex items-center pl-4 before:absolute before:left-1.5 before:content-['·'] before:text-muted"
          >
            {t}
          </span>
        ))}
      </p>
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
  art = "search",
  bare = false,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  art?: ArtKind;
  /** Drop the card frame when the empty state already sits inside a card. */
  bare?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center gap-3 px-6 text-center ${bare ? "py-6" : "card py-10"}`}>
      <SpotArt kind={art} />
      <h3 className="text-lg font-semibold text-balance">{title}</h3>
      {children && <div className="max-w-md text-sm text-muted">{children}</div>}
      {action}
    </div>
  );
}

export function fee(f: string) {
  return feeBandLabel(f);
}

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <span aria-hidden>/</span>}
            {it.href ? <Link href={it.href} className="hover:text-brand-700">{it.label}</Link> : <span className="text-ink">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function ResultsSkeleton() {
  return (
    <div className="space-y-4" aria-busy aria-label="Loading results">
      <div className="h-8 w-64 animate-pulse rounded-lg bg-line" />
      <div className="h-24 animate-pulse rounded-2xl bg-line/60" />
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="card h-48 animate-pulse" />)}
      </div>
    </div>
  );
}
