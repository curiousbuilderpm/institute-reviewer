import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { BOARDS, CHILD_AGES, CITIES, FEE_BANDS, INSTITUTION_TYPE_LABEL, INSTITUTION_TYPES, cityName, formatAge, parameter } from "@/lib/constants";
import { getSavedIds, getTopicSnippets, searchInstitutions } from "@/lib/queries";
import type { DirectoryQuery } from "@/lib/validation";
import { AutoSubmitSelect } from "./AutoSubmitSelect";
import { CompareTray } from "./CompareTray";
import { InstitutionCard } from "./InstitutionCard";
import { ParamChipBar } from "./ParamChipBar";
import { EmptyState, ScoreLegend } from "./ui";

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
    ...patch,
  };
  const s = new URLSearchParams(Object.entries(base).filter(([, v]) => v) as [string, string][]);
  return `?${s.toString()}`;
}

export async function DirectoryView({ q, basePath = "/schools", heading }: { q: DirectoryQuery; basePath?: string; heading?: string }) {
  const user = await getCurrentUser();
  const [res, saved] = await Promise.all([searchInstitutions(q), getSavedIds(user?.id)]);
  const selected = q.params.length ? q.params : ["overall"];
  // FB-004: when a category is selected, cards quote what parents said about the first one.
  const topicKey = q.params.find((p) => p !== "overall");
  const snippets = topicKey ? await getTopicSnippets(res.results.map((i) => i.id), [topicKey], 2) : null;
  const activeFilters = [q.q && `“${q.q}”`, q.city && cityName(q.city), q.type && INSTITUTION_TYPE_LABEL[q.type], q.board, q.fee && FEE_BANDS.find((f) => f.key === q.fee)?.label, q.age !== undefined && `Admits age ${formatAge(q.age)}`, q.verified && "Verified only"].filter(Boolean);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {heading ?? (q.type === "nursery" ? "Nurseries & preschools" : q.type === "school" ? "Schools" : "Nurseries & schools")}
        {q.city && !heading ? ` in ${cityName(q.city)}` : ""}
      </h1>

      <form
        action={basePath}
        className={`mt-4 grid grid-cols-2 gap-2 ${basePath === "/schools" ? "lg:grid-cols-[2fr_repeat(5,minmax(0,1fr))_auto]" : "lg:grid-cols-[2fr_repeat(4,minmax(0,1fr))_auto]"}`}
        role="search"
      >
        {q.params.length > 0 && <input type="hidden" name="params" value={q.params.join(",")} />}
        {basePath !== "/schools" ? null : (
          <AutoSubmitSelect name="city" defaultValue={q.city ?? ""} className="input lg:order-2" aria-label="City">
            <option value="">All cities</option>
            {CITIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </AutoSubmitSelect>
        )}
        <input name="q" defaultValue={q.q} placeholder="Name, locality or pincode" className="input col-span-2 lg:order-1 lg:col-span-1" aria-label="Search" />
        <AutoSubmitSelect name="type" defaultValue={q.type ?? ""} className="input lg:order-3" aria-label="Type">
          <option value="">Nursery & school</option>
          {INSTITUTION_TYPES.map((t) => <option key={t} value={t}>{INSTITUTION_TYPE_LABEL[t]} ({res.facets.type[t]})</option>)}
        </AutoSubmitSelect>
        <AutoSubmitSelect name="board" defaultValue={q.board ?? ""} className="input lg:order-4" aria-label="Board / curriculum">
          <option value="">Any board</option>
          {BOARDS.map((b) => <option key={b} value={b} disabled={!res.facets.board[b] && q.board !== b}>{b} ({res.facets.board[b]})</option>)}
        </AutoSubmitSelect>
        <AutoSubmitSelect name="fee" defaultValue={q.fee ?? ""} className="input lg:order-5" aria-label="Annual fee">
          <option value="">Any fee</option>
          {FEE_BANDS.map((f) => <option key={f.key} value={f.key}>{f.label} ({res.facets.fee[f.key]})</option>)}
        </AutoSubmitSelect>
        <AutoSubmitSelect name="age" defaultValue={q.age !== undefined ? String(q.age) : ""} className="input lg:order-6" aria-label="Child's age">
          <option value="">Child&apos;s age: any</option>
          {CHILD_AGES.map((a) => <option key={a} value={a}>Child is {formatAge(a)} yrs</option>)}
        </AutoSubmitSelect>
        <button className="btn-primary lg:order-7">Apply</button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <Link
          href={qs(q, { verified: q.verified ? undefined : "1", page: undefined })}
          className={q.verified ? "chip-on" : "chip-off"}
          aria-pressed={!!q.verified}
        >
          ✓ Verified / claimed only ({res.facets.verified})
        </Link>
        {activeFilters.length > 0 && (
          <Link href={q.params.length ? `${basePath}?params=${q.params.join(",")}` : basePath} className="text-brand-700 hover:underline">
            Clear filters
          </Link>
        )}
      </div>

      <div className="card mt-4 p-4">
        <Suspense>
          <ParamChipBar />
        </Suspense>
        {q.params.length > 0 && (
          <p className="mt-2 text-xs text-muted">
            Ranked by a sample-size-adjusted average of {q.params.map((p) => parameter(p)?.short).join(", ")}. Institutions with few ratings are pulled towards the platform average, so a single review cannot top the list.
          </p>
        )}
        <ScoreLegend className="mt-2" />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          <strong className="text-ink">{res.total}</strong> {res.total === 1 ? "result" : "results"}
          {activeFilters.length ? ` · ${activeFilters.join(" · ")}` : ""}
        </p>
        <div className="flex items-center gap-1 text-sm">
          <span className="text-muted">Sort:</span>
          {(
            [
              ["match", q.params.length ? "Best match" : "Top rated"],
              ["reviews", "Most reviewed"],
              ["name", "A–Z"],
            ] as const
          ).map(([k, label]) => (
            <Link key={k} href={qs(q, { sort: k === "match" ? undefined : k, page: undefined })} className={(q.sort ?? "match") === k ? "chip-on py-1" : "chip-off py-1"}>
              {label}
            </Link>
          ))}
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
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {res.results.map((i) => (
              <InstitutionCard
                key={i.id}
                inst={i}
                selectedParams={selected}
                saved={saved.has(i.id)}
                topic={topicKey ? { key: topicKey, snippets: snippets?.get(i.id)?.get(topicKey) ?? [] } : undefined}
              />
            ))}
          </div>
        )}
      </div>

      {res.pageCount > 1 && (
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
