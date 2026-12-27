import Link from "next/link";
import { CITIES } from "@/lib/constants";
import { GUILD_POST_TYPES, GUILD_SORTS, TUITION_MODES, type GuildPostType } from "@/lib/guild/constants";
import type { GuildQuery } from "@/lib/guild/validation";

type Q = GuildQuery & Record<string, unknown>;

/** Builds a URL for `base` with the current query, a patch applied, and page reset. */
export function hrefWith(base: string, q: Q, patch: Partial<Record<keyof GuildQuery, string | number | undefined>>) {
  const sp = new URLSearchParams();
  const merged: Record<string, unknown> = { ...q, page: undefined, ...patch };
  for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  const s = sp.toString();
  return s ? `${base}?${s}` : base;
}

type Props = {
  base: string;
  q: GuildQuery;
  /** Type chips to offer; omit to hide them. */
  types?: GuildPostType[];
  showSort?: boolean;
  /** Jobs board extras. */
  jobFilters?: boolean;
  placeholder?: string;
};

/** Search + filters + sort, all plain GET links/forms so they work without JS and are shareable. */
export function FeedToolbar({
  base,
  q,
  types,
  showSort = true,
  jobFilters = false,
  placeholder = "Search posts, subjects, #tags",
}: Props) {
  const typeOptions = types ? GUILD_POST_TYPES.filter((t) => types.includes(t.key)) : [];
  const active = jobFilters ? q.kind : q.type;
  const typeKey = jobFilters ? "kind" : "type";
  return (
    <div className="card space-y-3 p-3 sm:p-4">
      <form action={base} method="get" role="search" className="flex flex-col gap-2 @lg:flex-row">
        {/* keep non-form filters when searching */}
        {(["type", "kind", "sort", "institution", "mode"] as const).map((k) =>
          q[k] ? <input key={k} type="hidden" name={k} value={String(q[k])} /> : null,
        )}
        <label className="sr-only" htmlFor="guild-q">
          Search
        </label>
        <input
          id="guild-q"
          name="q"
          defaultValue={q.q ?? ""}
          className="input flex-1"
          placeholder={placeholder}
          maxLength={80}
        />
        {jobFilters && (
          <>
            <label className="sr-only" htmlFor="guild-subject">
              Subject
            </label>
            <input
              id="guild-subject"
              name="subject"
              defaultValue={q.subject ?? ""}
              className="input @lg:w-36"
              placeholder="Subject"
              maxLength={40}
            />
          </>
        )}
        <label className="sr-only" htmlFor="guild-city">
          City
        </label>
        <select id="guild-city" name="city" defaultValue={q.city ?? ""} className="input @lg:w-40">
          <option value="">All cities</option>
          {CITIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-primary">
          Search
        </button>
      </form>

      {typeOptions.length > 1 && (
        <div className="flex flex-wrap gap-2" aria-label="Filter by type">
          <Link
            href={hrefWith(base, q, { [typeKey]: undefined })}
            className={!active ? "chip-on" : "chip-off"}
            aria-current={!active ? "true" : undefined}
          >
            All
          </Link>
          {typeOptions.map((t) => (
            <Link
              key={t.key}
              href={hrefWith(base, q, { [typeKey]: active === t.key ? undefined : t.key })}
              className={active === t.key ? "chip-on" : "chip-off"}
              aria-current={active === t.key ? "true" : undefined}
            >
              <span aria-hidden>{t.icon}</span>
              {t.plural}
            </Link>
          ))}
        </div>
      )}

      {jobFilters && (
        <div className="flex flex-wrap items-center gap-2" aria-label="Tuition mode">
          <span className="text-muted text-xs font-medium">Mode:</span>
          {TUITION_MODES.map((m) => (
            <Link
              key={m.key}
              href={hrefWith(base, q, { mode: q.mode === m.key ? undefined : m.key })}
              className={`${q.mode === m.key ? "chip-on" : "chip-off"} px-2.5 py-1 text-xs`}
            >
              {m.label}
            </Link>
          ))}
        </div>
      )}

      {showSort && (
        <div className="border-line flex flex-wrap items-center gap-x-1 gap-y-2 border-t pt-3 text-sm">
          <span className="text-muted mr-1 text-xs font-medium">Sort by:</span>
          {GUILD_SORTS.map((s) => {
            const on = (q.sort ?? "recent") === s.key;
            return (
              <Link
                key={s.key}
                href={hrefWith(base, q, { sort: s.key === "recent" ? undefined : s.key })}
                aria-current={on ? "true" : undefined}
                className={`rounded-full px-3 py-1 font-medium ${on ? "bg-ink text-white" : "text-muted hover:bg-canvas hover:text-ink"}`}
              >
                {s.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Pager({ base, q, page, pageCount }: { base: string; q: GuildQuery; page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between">
      {page > 1 ? (
        <Link href={hrefWith(base, q, { page: page - 1 })} className="btn-secondary" rel="prev">
          ← Newer
        </Link>
      ) : (
        <span />
      )}
      <span className="text-muted text-sm">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={hrefWith(base, q, { page: page + 1 })} className="btn-secondary" rel="next">
          More →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

/** Active filter summary with clear-all, e.g. "Posts about Delhi Public School · Clear". */
export function ActiveFilters({
  base,
  q,
  institutionName,
}: {
  base: string;
  q: GuildQuery;
  institutionName?: string | null;
}) {
  const bits = [
    q.q && `“${q.q}”`,
    q.subject && `subject: ${q.subject}`,
    institutionName && `about ${institutionName}`,
  ].filter(Boolean);
  if (!bits.length && !q.city) return null;
  return (
    <p className="text-muted flex flex-wrap items-center gap-2 text-sm">
      Showing posts {bits.join(", ")}
      {q.city && <> in {CITIES.find((c) => c.slug === q.city)?.name}</>}
      <Link href={base} className="text-brand-700 font-medium hover:underline">
        Clear filters
      </Link>
    </p>
  );
}
