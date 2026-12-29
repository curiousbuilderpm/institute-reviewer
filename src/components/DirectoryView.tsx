import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { BOARDS, CHILD_AGES, CITIES, FEE_BANDS, INSTITUTION_TYPE_LABEL, INSTITUTION_TYPES, cityName, formatAge, parameter } from "@/lib/constants";
import { getSavedIds, getTopicSnippets, searchInstitutions } from "@/lib/queries";
import type { DirectoryQuery } from "@/lib/validation";
import { AutoSubmitSelect } from "./AutoSubmitSelect";
import { CompareTray } from "./CompareTray";
import { DirectoryMap, type MapPoint } from "./DirectoryMap";
import { InstitutionCard } from "./InstitutionCard";
import { ParamChipBar } from "./ParamChipBar";
import { EmptyState, ScoreLegend, Toggle, ToneLegend } from "./ui";

/** Map view shows every match on one map instead of paging. */
const MAP_LIMIT = 200;

function qs(q: DirectoryQuery, patch: Record<string, string | undefined>) {
  const base: Record<string, string | undefined> = {
    q: q.q,
    city: q.city,
    type: q.type,
    board: q.board,
    fee: q.fee,
    age: q.age !== undefined ? String(q.age) : undefined,
    verified: q.verified,
    params: q.params.join(",") || undefined,
    sort: q.sort,
    page: q.page ? String(q.page) : undefined,
    view: q.view,
    ...patch,
  };
  const s = new URLSearchParams(Object.entries(base).filter(([, v]) => v) as [string, string][]);
  return `?${s.toString()}`;
}

const pill = (on: boolean) => `chip-select ${on ? "chip-select-on" : ""}`;

export async function DirectoryView({ q, basePath = "/schools", heading }: { q: DirectoryQuery; basePath?: string; heading?: string }) {
  const user = await getCurrentUser();
  const isMap = q.view === "map";
  const [res, saved] = await Promise.all([
    searchInstitutions(isMap ? { ...q, page: undefined } : q, isMap ? MAP_LIMIT : undefined),
    getSavedIds(user?.id),
  ]);
  const selected = q.params.length ? q.params : ["overall"];
  // FB-004: when a category is selected, cards quote what parents said about the first one.
  const topicKey = q.params.find((p) => p !== "overall");
  const snippets = topicKey ? await getTopicSnippets(res.results.map((i) => i.id), [topicKey], 2) : null;
  const activeFilters = [q.q && `“${q.q}”`, q.city && cityName(q.city), q.type && INSTITUTION_TYPE_LABEL[q.type], q.board, q.fee && FEE_BANDS.find((f) => f.key === q.fee)?.label, q.age !== undefined && `Admits age ${formatAge(q.age)}`, q.verified && "Verified only"].filter(Boolean);
  const cityFixed = basePath !== "/schools";
  const points: MapPoint[] = isMap
    ? res.results
        .filter((i) => i.lat !== null && i.lng !== null)
        .map((i) => ({
          slug: i.slug,
          name: i.name,
          locality: `${i.locality}, ${cityName(i.city)}`,
          lat: i.lat!,
          lng: i.lng!,
          score: q.params.length ? i.match.score : (i.agg.params.overall?.avg ?? null),
          reviews: i.agg.reviewCount,
        }))
    : [];

  const cards = res.results.map((i) => (
    <InstitutionCard
      key={i.id}
      inst={i}
      selectedParams={selected}
      saved={saved.has(i.id)}
      topic={topicKey ? { key: topicKey, snippets: snippets?.get(i.id)?.get(topicKey) ?? [] } : undefined}
    />
  ));

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {heading ?? (q.type === "nursery" ? "Nurseries & preschools" : q.type === "school" ? "Schools" : "Nurseries & schools")}
        {q.city && !heading ? ` in ${cityName(q.city)}` : ""}
      </h1>

      {/* Filter bar (Airbnb): search pill + one pill per filter, filled when set. */}
      <form action={basePath} role="search" className="mt-4 space-y-3">
        {q.params.length > 0 && <input type="hidden" name="params" value={q.params.join(",")} />}
        {q.view && <input type="hidden" name="view" value={q.view} />}
        {q.sort && <input type="hidden" name="sort" value={q.sort} />}
        {q.verified && <input type="hidden" name="verified" value={q.verified} />}
        <div className="flex items-center gap-2 rounded-full border border-line bg-white p-1.5 pl-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
          <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm10 17-5-5" strokeLinecap="round" />
          </svg>
          <input
            name="q"
            defaultValue={q.q}
            placeholder="Name, locality or pincode"
            className="min-w-0 flex-1 bg-transparent py-1.5 text-[15px] placeholder:text-muted/70 focus:outline-none"
            aria-label="Search"
          />
          <button className="btn-primary rounded-full px-5 py-2">Search</button>
        </div>
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {!cityFixed && (
            <AutoSubmitSelect name="city" defaultValue={q.city ?? ""} className={pill(!!q.city)} aria-label="City">
              <option value="">All cities</option>
              {CITIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </AutoSubmitSelect>
          )}
          <AutoSubmitSelect name="type" defaultValue={q.type ?? ""} className={pill(!!q.type)} aria-label="Type">
            <option value="">Nursery & school</option>
            {INSTITUTION_TYPES.map((t) => <option key={t} value={t}>{INSTITUTION_TYPE_LABEL[t]} ({res.facets.type[t]})</option>)}
          </AutoSubmitSelect>
          <AutoSubmitSelect name="board" defaultValue={q.board ?? ""} className={pill(!!q.board)} aria-label="Board / curriculum">
            <option value="">Any board</option>
            {BOARDS.map((b) => <option key={b} value={b} disabled={!res.facets.board[b] && q.board !== b}>{b} ({res.facets.board[b]})</option>)}
          </AutoSubmitSelect>
          <AutoSubmitSelect name="fee" defaultValue={q.fee ?? ""} className={pill(!!q.fee)} aria-label="Annual fee">
            <option value="">Any fee</option>
            {FEE_BANDS.map((f) => <option key={f.key} value={f.key}>{f.label} ({res.facets.fee[f.key]})</option>)}
          </AutoSubmitSelect>
          <AutoSubmitSelect name="age" defaultValue={q.age !== undefined ? String(q.age) : ""} className={pill(q.age !== undefined)} aria-label="Child's age">
            <option value="">Child&apos;s age: any</option>
            {CHILD_AGES.map((a) => <option key={a} value={a}>Child is {formatAge(a)} yrs</option>)}
          </AutoSubmitSelect>
          <Link
            href={qs(q, { verified: q.verified ? undefined : "1", page: undefined })}
            className={`${q.verified ? "chip-on" : "chip-off"} py-2`}
            aria-pressed={!!q.verified}
          >
            ✓ Verified / claimed only ({res.facets.verified})
          </Link>
          {activeFilters.length > 0 && (
            <Link
              href={`${basePath}${qs({ ...q, q: undefined, city: cityFixed ? q.city : undefined, type: undefined, board: undefined, fee: undefined, age: undefined, verified: undefined, page: undefined }, {})}`}
              className="shrink-0 px-2 text-sm font-medium text-brand-700 hover:underline"
            >
              Clear filters
            </Link>
          )}
        </div>
      </form>

      {/* Ranking: chips stay visible; the maths is one click away (Notion progressive disclosure). */}
      <div className="card mt-4 p-4">
        <Suspense>
          <ParamChipBar />
        </Suspense>
        <Toggle
          className="mt-2"
          title={<span className="text-muted">{q.params.length > 0 ? `How “best match” is worked out` : "How scores work"}</span>}
        >
          {q.params.length > 0 && (
            <p className="text-xs text-muted">
              Ranked by a sample-size-adjusted average of {q.params.map((p) => parameter(p)?.short).join(", ")}. Institutions with few ratings are pulled towards the platform average, so a single review cannot top the list.
            </p>
          )}
          <ScoreLegend className="mt-1" />
          <ToneLegend className="mt-2" />
        </Toggle>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          <strong className="text-ink">{res.total}</strong> {res.total === 1 ? "result" : "results"}
          {activeFilters.length ? ` · ${activeFilters.join(" · ")}` : ""}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="seg" role="group" aria-label="Sort">
            {(
              [
                ["match", q.params.length ? "Best match" : "Top rated"],
                ["reviews", "Most reviewed"],
                ["name", "A–Z"],
              ] as const
            ).map(([k, label]) => {
              const on = (q.sort ?? "match") === k;
              return (
                <Link key={k} href={qs(q, { sort: k === "match" ? undefined : k, page: undefined })} className={on ? "seg-item-on" : "seg-item"} aria-current={on ? "true" : undefined}>
                  {label}
                </Link>
              );
            })}
          </div>
          <div className="seg" role="group" aria-label="View">
            <Link href={qs(q, { view: undefined })} className={!isMap ? "seg-item-on" : "seg-item"} aria-current={!isMap ? "true" : undefined}>
              <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M4 5h12M4 10h12M4 15h12" strokeLinecap="round" /></svg>
              List
            </Link>
            <Link href={qs(q, { view: "map", page: undefined })} className={isMap ? "seg-item-on" : "seg-item"} aria-current={isMap ? "true" : undefined}>
              <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="m2.5 5 5-2 5 2 5-2v12l-5 2-5-2-5 2zM7.5 3v12M12.5 5v12" strokeLinejoin="round" /></svg>
              Map
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-4">
        {res.results.length === 0 ? (
          <EmptyState
            title="No nurseries or schools match yet"
            action={<Link href={basePath} className="btn-secondary">Reset filters</Link>}
          >
            Try removing a filter or searching a nearby locality. We are adding institutions city by city — missing one?
            Write the first review and our team will add the listing.
          </EmptyState>
        ) : isMap ? (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <div className="h-[55vh] lg:sticky lg:top-20 lg:order-2 lg:h-[calc(100vh-7rem)]">
              <DirectoryMap points={points} scoreLabel={q.params.length ? "match details" : "reviews"} />
            </div>
            <div className="grid content-start gap-4 lg:order-1">
              {points.length < res.results.length && (
                <p className="text-xs text-muted">{res.results.length - points.length} result(s) have no map location yet and are listed only.</p>
              )}
              {cards}
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards}</div>
        )}
      </div>

      {!isMap && res.pageCount > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Pagination">
          {Array.from({ length: res.pageCount }, (_, i) => i + 1).map((p) => (
            <Link key={p} href={qs(q, { page: p === 1 ? undefined : String(p) })} className={p === res.page ? "chip-on" : "chip-off"} aria-current={p === res.page ? "page" : undefined}>
              {p}
            </Link>
          ))}
        </nav>
      )}
      <Suspense>
        <CompareTray />
      </Suspense>
    </div>
  );
}
