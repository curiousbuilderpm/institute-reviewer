import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReviewCard } from "@/components/ReviewCard";
import { SaveButton } from "@/components/SaveButton";
import { Breadcrumbs, EmptyState, MetaLine, ParamBar, Stars, TypeBadge, VerificationBadge, fee } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/session";
import { DETAIL_PARAMETERS, MIN_RESPONSES_TO_SHOW, SITE, STAGES, cityName } from "@/lib/constants";
import { getAggregates, getApprovedReviews, getInstitutionBySlug, getSavedIds } from "@/lib/queries";
import { countThemes, isShowable } from "@/lib/scoring";
import { firstParam } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/schools/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const inst = await getInstitutionBySlug(slug);
  if (!inst) return { title: "Not found" };
  const agg = (await getAggregates([inst.id])).get(inst.id)!;
  const rating = agg.params.overall ? ` Rated ${agg.params.overall.avg}/5 by ${agg.reviewCount} verified parents.` : "";
  return {
    title: `${inst.name}, ${inst.locality} — parent reviews, fees & ratings`,
    description: `${inst.boards.join("/")} ${inst.type} in ${inst.locality}, ${cityName(inst.city)}.${rating} See fees, safety, transport and teacher ratings.`,
    alternates: { canonical: `/schools/${inst.slug}` },
    openGraph: { title: inst.name, description: inst.description ?? undefined },
  };
}

export default async function InstitutionPage({ params, searchParams }: PageProps<"/schools/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const inst = await getInstitutionBySlug(slug);
  if (!inst) notFound();
  const stage = firstParam(sp.stage);
  const board = firstParam(sp.board);
  const user = await getCurrentUser();
  const [aggMap, feed, allApproved, saved] = await Promise.all([
    getAggregates([inst.id]),
    getApprovedReviews(inst.id, { stage, board }),
    getApprovedReviews(inst.id, {}),
    getSavedIds(user?.id),
  ]);
  const agg = aggMap.get(inst.id)!;
  const overall = agg.params.overall;
  const pros = countThemes(allApproved.map((r) => r.pros)).slice(0, 5);
  const cons = countThemes(allApproved.map((r) => r.cons)).slice(0, 5);
  const shown = DETAIL_PARAMETERS.filter((p) => isShowable(agg.params[p.key]));
  const hidden = DETAIL_PARAMETERS.filter((p) => !isShowable(agg.params[p.key]));
  const stagesHere = STAGES.filter((s) => (s.for as readonly string[]).includes(inst.type));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": inst.type === "nursery" ? "Preschool" : "School",
    name: inst.name,
    url: `${SITE.url}/schools/${inst.slug}`,
    address: { "@type": "PostalAddress", addressLocality: inst.locality, addressRegion: cityName(inst.city), postalCode: inst.pincode, addressCountry: "IN" },
    ...(inst.lat && inst.lng ? { geo: { "@type": "GeoCoordinates", latitude: inst.lat, longitude: inst.lng } } : {}),
    ...(overall && agg.reviewCount >= MIN_RESPONSES_TO_SHOW
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: overall.avg, reviewCount: agg.reviewCount, bestRating: 5, worstRating: 1 } }
      : {}),
  };

  return (
    <div className="container-page py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: `/city/${inst.city}`, label: cityName(inst.city) }, { label: inst.name }]} />

      <header className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap gap-1.5">
            <TypeBadge type={inst.type} />
            <VerificationBadge status={inst.verificationStatus} />
            {inst.isDemo && <span className="badge bg-amber-100 text-amber-900">Demo listing</span>}
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{inst.name}</h1>
          <MetaLine items={[`${inst.locality}, ${cityName(inst.city)} ${inst.pincode}`, inst.boards.join(" / "), inst.gradesLabel, fee(inst.feeBand), inst.establishedYear && `Est. ${inst.establishedYear}`]} />
          {inst.description && <p className="mt-3 max-w-2xl text-[15px]">{inst.description}</p>}
          {inst.lat && inst.lng && (
            <a
              className="mt-2 inline-block text-sm font-medium text-brand-700 hover:underline"
              href={`https://www.openstreetmap.org/?mlat=${inst.lat}&mlon=${inst.lng}#map=16/${inst.lat}/${inst.lng}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              📍 View on map
            </a>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <SaveButton institutionId={inst.id} initial={saved.has(inst.id)} />
          <Link href={`/reviews/new?institution=${inst.slug}`} className="btn-primary">Write a review</Link>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <section className="card p-5" aria-labelledby="ratings-h">
            <h2 id="ratings-h" className="sr-only">Ratings</h2>
            {overall ? (
              <div className="flex items-center gap-3">
                <span className="text-4xl font-bold">{overall.avg.toFixed(1)}</span>
                <div>
                  <Stars value={overall.avg} size="md" />
                  <p className="text-sm text-muted">{agg.reviewCount} verified reviews · {agg.recommendPct}% recommend</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted">No approved reviews yet.</p>
            )}
            <div className="mt-5 space-y-3">
              {shown.map((p) => <ParamBar key={p.key} label={p.label} agg={agg.params[p.key]} />)}
            </div>
            {hidden.length > 0 && (
              <details className="mt-4 text-sm">
                <summary className="cursor-pointer text-muted">
                  {hidden.length} parameter{hidden.length > 1 ? "s" : ""} need more ratings (min {MIN_RESPONSES_TO_SHOW})
                </summary>
                <div className="mt-3 space-y-3">
                  {hidden.map((p) => <ParamBar key={p.key} label={p.label} agg={agg.params[p.key]} />)}
                </div>
              </details>
            )}
          </section>

          {(pros.length > 0 || cons.length > 0) && (
            <section className="card p-5 text-sm">
              <h2 className="font-semibold">What parents mention</h2>
              <p className="mt-0.5 text-xs text-muted">Themes counted from the “liked” and “could improve” notes in approved reviews.</p>
              <div className="mt-3 grid grid-cols-2 gap-4">
                <div>
                  <p className="mb-1.5 font-medium text-brand-800">Praised</p>
                  <ul className="space-y-1">{pros.map((t) => <li key={t.key} className="flex justify-between"><span>{t.label}</span><span className="text-muted">{t.count}</span></li>)}</ul>
                </div>
                <div>
                  <p className="mb-1.5 font-medium text-amber-900">Concerns</p>
                  <ul className="space-y-1">{cons.map((t) => <li key={t.key} className="flex justify-between"><span>{t.label}</span><span className="text-muted">{t.count}</span></li>)}</ul>
                </div>
              </div>
            </section>
          )}
          <Link href={`/compare?s=${inst.slug}`} className="btn-secondary w-full">Compare with others</Link>
        </aside>

        <section aria-labelledby="reviews-h">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="reviews-h" className="text-xl font-semibold">Parent reviews</h2>
            <form className="flex gap-2" action={`/schools/${inst.slug}`}>
              <select name="stage" defaultValue={stage ?? ""} className="input py-2 text-sm" aria-label="Filter by stage">
                <option value="">All stages</option>
                {stagesHere.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
              {inst.boards.length > 1 && (
                <select name="board" defaultValue={board ?? ""} className="input py-2 text-sm" aria-label="Filter by board">
                  <option value="">All boards</option>
                  {inst.boards.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              )}
              <button className="btn-secondary py-2">Filter</button>
            </form>
          </div>
          <div className="mt-4 space-y-4">
            {feed.length === 0 ? (
              <EmptyState
                title={stage || board ? "No reviews match this filter" : "Be the first parent to review"}
                action={<Link href={`/reviews/new?institution=${inst.slug}`} className="btn-primary">Write a review</Link>}
              >
                Reviews are anonymous to the public and checked by our moderators before they appear.
              </EmptyState>
            ) : (
              feed.map((r) => <ReviewCard key={r.id} r={r} />)
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
