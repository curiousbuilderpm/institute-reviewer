import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { CompareFromTray } from "@/components/CompareFromTray";
import { ComparePicker } from "@/components/ComparePicker";
import { ParamChipBar } from "@/components/ParamChipBar";
import { SnippetLine } from "@/components/TopicSnippets";
import {
  EmptyState,
  InstitutionCover,
  ScaleAnchors,
  ScoreLegend,
  ScorePill,
  Stars,
  StatusBadge,
  ToneLegend,
  TypeBadge,
  VerificationBadge,
  fee,
} from "@/components/ui";
import { DETAIL_PARAMETERS, MAX_COMPARE, MIN_RESPONSES_TO_SHOW, cityName } from "@/lib/constants";
import { getInstitutionsBySlugs, getTopicSnippets, institutionOptions } from "@/lib/queries";
import { weightedScore } from "@/lib/scoring";
import { firstParam } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Compare nurseries & schools side by side", robots: { index: false } };

export default async function ComparePage({ searchParams }: PageProps<"/compare">) {
  const sp = await searchParams;
  const slugs = (firstParam(sp.s) ?? "").split(",").filter(Boolean).slice(0, MAX_COMPARE);
  const selected = (firstParam(sp.params) ?? "").split(",").filter((k) => DETAIL_PARAMETERS.some((p) => p.key === k));
  const [items, options] = await Promise.all([getInstitutionsBySlugs(slugs), institutionOptions()]);
  // FB-004: one quote per institution for each selected category.
  const snippets = await getTopicSnippets(items.map((i) => i.id), selected, 1);
  const ordered = [...DETAIL_PARAMETERS].sort((a, b) => Number(selected.includes(b.key)) - Number(selected.includes(a.key)));

  const best = (vals: (number | null)[]) => {
    const nums = vals.filter((v): v is number => v !== null);
    return nums.length > 1 ? Math.max(...nums) : null;
  };
  const scored = items.map((i) => ({ ...i, match: weightedScore(i.agg.params, selected.length ? selected : ["overall"]) }));
  const paramVal = (i: (typeof items)[number], k: string) => {
    const a = i.agg.params[k];
    return a && a.count >= MIN_RESPONSES_TO_SHOW ? a.avg : null;
  };

  return (
    <div className="container-page py-6">
      {slugs.length === 0 && <CompareFromTray />}
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Compare side by side</h1>
      <p className="mt-1 text-sm text-muted">Up to {MAX_COMPARE} institutions. Parameter scores appear once {MIN_RESPONSES_TO_SHOW}+ parents have rated them.</p>
      <ScoreLegend className="mt-2" />
      <ToneLegend className="mt-2" />

      <div className="mt-4 space-y-4">
        <ComparePicker
          options={options.map((o) => ({ slug: o.slug, name: o.name, city: o.city, locality: o.locality }))}
          current={items.map((o) => ({ slug: o.slug, name: o.name, city: o.city, locality: o.locality }))}
          params={selected.join(",")}
        />
        <div className="card p-4">
          <Suspense><ParamChipBar label="Highlight the parameters you care about" /></Suspense>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-6">
          <EmptyState art="compare" title="Nothing to compare yet" action={<Link className="btn-primary" href="/schools">Browse nurseries & schools</Link>}>
            Tick “Compare” on up to {MAX_COMPARE} institutions while browsing, or add them with the picker above.
          </EmptyState>
        </div>
      ) : (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line-strong">
                <th className="sticky left-0 z-10 w-44 bg-white px-3 py-3 text-left text-xs font-medium text-muted">
                  {items.length} of {MAX_COMPARE} selected
                </th>
                {scored.map((i) => (
                  <th key={i.id} className="px-3 py-3 text-left align-top font-normal">
                    <div className="flex items-start gap-2.5">
                      <InstitutionCover slug={i.slug} name={i.name} type={i.type} className="size-10 shrink-0 rounded-lg" initials={false} />
                      <div className="min-w-0">
                        <Link href={`/schools/${i.slug}`} className="font-semibold text-ink hover:text-brand-700">{i.name}</Link>
                        <p className="text-xs text-muted">{i.locality}, {cityName(i.city)}</p>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <Group label="Summary" span={items.length + 1} />
              {selected.length > 0 && (
                <Row label="Your match score" strong>
                  {scored.map((i) => {
                    const b = best(scored.map((x) => x.match.score));
                    return (
                      <Cell key={i.id} best={b !== null && i.match.score === b}>
                        {i.match.score !== null ? <ScorePill score={i.match.score} label="match" /> : "—"}
                      </Cell>
                    );
                  })}
                </Row>
              )}
              <Row label="Overall">
                {items.map((i) => {
                  const b = best(items.map((x) => x.agg.params.overall?.avg ?? null));
                  const o = i.agg.params.overall;
                  return (
                    <Cell key={i.id} best={!!o && o.avg === b}>
                      {o ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Stars value={o.avg} /> <strong>{o.avg.toFixed(1)}</strong>
                        </span>
                      ) : (
                        "—"
                      )}
                    </Cell>
                  );
                })}
              </Row>
              <Row label="Reviews · recommend">
                {items.map((i) => (
                  <Cell key={i.id}>
                    {i.agg.reviewCount} · {i.agg.recommendPct !== null ? `${i.agg.recommendPct}%` : "—"}
                  </Cell>
                ))}
              </Row>

              <Group label="Facts" span={items.length + 1} />
              <Row label="Type">{items.map((i) => <Cell key={i.id}><TypeBadge type={i.type} /></Cell>)}</Row>
              <Row label="Board">{items.map((i) => <Cell key={i.id}>{i.boards.join(" / ")}</Cell>)}</Row>
              <Row label="Grades">{items.map((i) => <Cell key={i.id}>{i.gradesLabel}</Cell>)}</Row>
              <Row label="Annual fee">{items.map((i) => <Cell key={i.id}>{fee(i.feeBand)}</Cell>)}</Row>
              <Row label="Listing">
                {items.map((i) => (
                  <Cell key={i.id}>
                    {i.verificationStatus === "unverified" ? (
                      <StatusBadge tone="neutral">Unverified</StatusBadge>
                    ) : (
                      <VerificationBadge status={i.verificationStatus} />
                    )}
                  </Cell>
                ))}
              </Row>

              <Group label="Parent ratings by topic" span={items.length + 1} />
              {ordered.map((p) => {
                const vals = items.map((i) => paramVal(i, p.key));
                const b = best(vals);
                return (
                  <Fragment key={p.key}>
                    <Row label={p.short} scaleFor={p.key} highlight={selected.includes(p.key)}>
                      {items.map((i, idx) => (
                        <Cell
                          key={i.id}
                          best={b !== null && vals[idx] === b}
                          note={p.key === "fees" ? `fee ${fee(i.feeBand)}` : undefined}
                        >
                          {vals[idx] !== null ? (
                            <ScorePill score={vals[idx]} />
                          ) : (
                            <span className="text-xs text-muted">{i.agg.params[p.key]?.count ?? 0}/{MIN_RESPONSES_TO_SHOW} ratings</span>
                          )}
                        </Cell>
                      ))}
                    </Row>
                    {selected.includes(p.key) && (
                      <Row label="What parents say" highlight>
                        {items.map((i) => {
                          const q = snippets.get(i.id)?.get(p.key)?.[0];
                          return (
                            <td key={i.id} className="px-3 py-2.5 align-top text-sm">
                              {q ? (
                                <ul><SnippetLine s={q} topicShort={p.short} href={`/schools/${i.slug}?about=${p.key}#r-${q.reviewId}`} /></ul>
                              ) : (
                                <span className="text-xs text-muted">No comments on {p.short.toLowerCase()} yet</span>
                              )}
                            </td>
                          );
                        })}
                      </Row>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Section header row (Linear group header). The label stays put while the table scrolls sideways. */
function Group({ label, span }: { label: string; span: number }) {
  return (
    <tr className="border-b border-line bg-canvas">
      <th colSpan={span} scope="colgroup" className="px-0 py-1.5 text-left text-xs font-semibold tracking-wide text-muted uppercase">
        <span className="sticky left-0 px-3">{label}</span>
      </th>
    </tr>
  );
}

/**
 * A labelled row. Parameter rows keep their 1★ / 5★ meaning one tap away
 * (FB-003) so the table stays dense; rows the parent highlighted show it open.
 */
function Row({
  label,
  scaleFor,
  children,
  highlight,
  strong,
}: {
  label: string;
  scaleFor?: string;
  children: React.ReactNode;
  highlight?: boolean;
  strong?: boolean;
}) {
  return (
    <tr className={`group border-b border-line last:border-0 ${highlight ? "bg-brand-50/60" : "hover:bg-canvas/60"}`}>
      <th
        scope="row"
        className={`sticky left-0 z-10 w-44 px-3 py-2.5 text-left align-top ${highlight ? "bg-brand-50" : "bg-white group-hover:bg-canvas"} ${strong || highlight ? "font-semibold" : "font-medium text-muted"}`}
      >
        {scaleFor ? (
          <details className="group/scale" open={highlight}>
            <summary className="cursor-pointer list-none">
              {highlight && <span aria-hidden className="text-brand-600">★ </span>}
              {label}
              <span aria-hidden className="ml-1 text-xs font-normal text-muted group-open/scale:text-brand-700">ⓘ</span>
            </summary>
            <ScaleAnchors paramKey={scaleFor} className="mt-0.5" />
          </details>
        ) : (
          <>
            {highlight && <span aria-hidden className="text-brand-600">★ </span>}
            {label}
          </>
        )}
      </th>
      {children}
    </tr>
  );
}

function Cell({ children, best, note }: { children: React.ReactNode; best?: boolean; note?: string }) {
  return (
    <td className="px-3 py-2.5 align-top tabular-nums">
      <span className="inline-flex flex-wrap items-center gap-1.5">
        {children}
        {best && <StatusBadge tone="brand" dot={false}>Best</StatusBadge>}
      </span>
      {note && <span className="mt-1 block text-xs text-muted">{note}</span>}
    </td>
  );
}
