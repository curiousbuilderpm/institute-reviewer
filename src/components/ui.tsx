import Link from "next/link";
import type { ReactNode } from "react";
import { feeBandLabel, INSTITUTION_TYPE_LABEL, MIN_RESPONSES_TO_SHOW, type InstitutionType } from "@/lib/constants";
import type { ParamAgg } from "@/lib/scoring";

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
  if (score === null) return <span className="badge bg-canvas text-muted">No ratings yet</span>;
  const tone = score >= 4 ? "bg-brand-700 text-white" : score >= 3.3 ? "bg-brand-100 text-brand-900" : "bg-amber-100 text-amber-900";
  return (
    <span className={`inline-flex items-baseline gap-1 rounded-lg px-2 py-1 text-sm font-bold ${tone}`}>
      {score.toFixed(1)}
      {label && <span className="text-[11px] font-medium opacity-80">{label}</span>}
    </span>
  );
}

export function ParamBar({ label, agg, highlight }: { label: string; agg?: ParamAgg; highlight?: boolean }) {
  const enough = !!agg && agg.count >= MIN_RESPONSES_TO_SHOW;
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 ${highlight ? "font-semibold" : ""}`}>
      <span className="truncate text-sm">{label}</span>
      <span className="text-sm tabular-nums">
        {enough ? agg!.avg.toFixed(1) : <span className="text-xs font-normal text-muted">{agg?.count ?? 0}/{MIN_RESPONSES_TO_SHOW} ratings</span>}
      </span>
      <div className="col-span-2 h-2 overflow-hidden rounded-full bg-canvas">
        {enough && (
          <div
            className={`h-full rounded-full ${highlight ? "bg-brand-600" : "bg-brand-500/70"}`}
            style={{ width: `${(agg!.avg / 5) * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}

export function VerificationBadge({ status }: { status: string }) {
  if (status === "claimed")
    return <span className="badge bg-brand-100 text-brand-800" title="Institution verified and manages this profile">✓ Claimed</span>;
  if (status === "verified")
    return <span className="badge bg-sky-100 text-sky-800" title="Details checked by Shala">✓ Verified listing</span>;
  return null;
}

export function TypeBadge({ type }: { type: string }) {
  return (
    <span className={`badge ${type === "nursery" ? "bg-pink-50 text-pink-800" : "bg-indigo-50 text-indigo-800"}`}>
      {INSTITUTION_TYPE_LABEL[type as InstitutionType] ?? type}
    </span>
  );
}

export function MetaLine({ items }: { items: (string | number | null | undefined | false)[] }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
      {items.filter(Boolean).map((t, i) => (
        <span key={i} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden>·</span>}
          {t}
        </span>
      ))}
    </p>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <div aria-hidden className="grid size-12 place-items-center rounded-full bg-brand-50 text-2xl">🔎</div>
      <h3 className="text-lg font-semibold">{title}</h3>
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
