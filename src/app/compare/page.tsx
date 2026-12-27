import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { CompareFromTray } from "@/components/CompareFromTray";
import { ComparePicker } from "@/components/ComparePicker";
import { ParamChipBar } from "@/components/ParamChipBar";
import { SnippetLine } from "@/components/TopicSnippets";
import { EmptyState, ScaleAnchors, ScoreLegend, Stars, fee } from "@/components/ui";
import { DETAIL_PARAMETERS, INSTITUTION_TYPE_LABEL, MAX_COMPARE, MIN_RESPONSES_TO_SHOW, cityName, type InstitutionType } from "@/lib/constants";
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
      <ScoreLegend className="mt-1" />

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
          <EmptyState title="Nothing to compare yet" action={<Link className="btn-primary" href="/schools">Browse nurseries & schools</Link>}>
            Tick “Compare” on up to {MAX_COMPARE} institutions while browsing, or add them with the picker above.
          </EmptyState>
        </div>
      ) : (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="sticky left-0 z-10 w-44 bg-white p-3 text-left font-medium text-muted">&nbsp;</th>
                {scored.map((i) => (
                  <th key={i.id} className="p-3 text-left align-top">
                    <Link href={`/schools/${i.slug}`} className="font-semibold text-ink hover:text-brand-700">{i.name}</Link>
                    <p className="font-normal text-muted">{i.locality}, {cityName(i.city)}</p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {selected.length > 0 && (
                <Row label="Your match score" strong>
                  {scored.map((i) => {
                    const b = best(scored.map((x) => x.match.score));
                    return <Cell key={i.id} best={b !== null && i.match.score === b}>{i.match.score?.toFixed(1) ?? "—"}</Cell>;
                  })}
                </Row>
              )}
              <Row label="Overall">
                {items.map((i) => {
                  const b = best(items.map((x) => x.agg.params.overall?.avg ?? null));
                  const o = i.agg.params.overall;
                  return (
                    <Cell key={i.id} best={!!o && o.avg === b}>
                      {o ? <span className="flex items-center gap-1.5"><Stars value={o.avg} /> {o.avg.toFixed(1)}</span> : "—"}
                    </Cell>
                  );
                })}
              </Row>
              <Row label="Reviews · recommend">{items.map((i) => <Cell key={i.id}>{i.agg.reviewCount} · {i.agg.recommendPct ?? "—"}%</Cell>)}</Row>
              <Row label="Type">{items.map((i) => <Cell key={i.id}>{INSTITUTION_TYPE_LABEL[i.type as InstitutionType]}</Cell>)}</Row>
              <Row label="Board">{items.map((i) => <Cell key={i.id}>{i.boards.join(" / ")}</Cell>)}</Row>
              <Row label="Grades">{items.map((i) => <Cell key={i.id}>{i.gradesLabel}</Cell>)}</Row>
              <Row label="Annual fee">{items.map((i) => <Cell key={i.id}>{fee(i.feeBand)}</Cell>)}</Row>
              <Row label="Listing">{items.map((i) => <Cell key={i.id} className="capitalize">{i.verificationStatus}</Cell>)}</Row>
              {ordered.map((p) => {
                const vals = items.map((i) => paramVal(i, p.key));
                const b = best(vals);
                return (
                  <Fragment key={p.key}>
                    <Row label={p.short} sub={<ScaleAnchors paramKey={p.key} className="mt-0.5" />} highlight={selected.includes(p.key)}>
                      {items.map((i, idx) => (
                        <Cell key={i.id} best={b !== null && vals[idx] === b}>
                          {vals[idx] !== null ? vals[idx]!.toFixed(1) : <span className="text-xs text-muted">{i.agg.params[p.key]?.count ?? 0}/{MIN_RESPONSES_TO_SHOW} ratings</span>}
                          {p.key === "fees" && <span className="block text-xs font-normal text-muted">fee {fee(i.feeBand)}</span>}
                        </Cell>
                      ))}
                    </Row>
                    {selected.includes(p.key) && (
                      <Row label="What parents say" highlight>
                        {items.map((i) => {
                          const q = snippets.get(i.id)?.get(p.key)?.[0];
                          return (
                            <td key={i.id} className="p-3 align-top text-sm">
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

function Row({ label, sub, children, highlight, strong }: { label: string; sub?: React.ReactNode; children: React.ReactNode; highlight?: boolean; strong?: boolean }) {
  return (
    <tr className={`border-b border-line last:border-0 ${highlight ? "bg-brand-50/60" : ""}`}>
      <th scope="row" className={`sticky left-0 z-10 p-3 text-left align-top ${highlight ? "bg-brand-50" : "bg-white"} ${strong || highlight ? "font-semibold" : "font-medium text-muted"}`}>
        {highlight && <span aria-hidden>★ </span>}
        {label}
        {sub}
      </th>
      {children}
    </tr>
  );
}

function Cell({ children, best, className = "" }: { children: React.ReactNode; best?: boolean; className?: string }) {
  return (
    <td className={`p-3 align-top tabular-nums ${best ? "font-bold text-brand-800" : ""} ${className}`}>
      {children}
      {best && <span className="ml-1 badge bg-brand-100 text-brand-800">best</span>}
    </td>
  );
}
