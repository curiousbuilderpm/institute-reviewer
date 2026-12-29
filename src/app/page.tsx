import Link from "next/link";
import { Suspense } from "react";
import { InstitutionCard } from "@/components/InstitutionCard";
import { ParamChipBar } from "@/components/ParamChipBar";
import { getCurrentUser } from "@/lib/auth/session";
import { CHILD_AGES, CITIES, FEE_BANDS, formatAge } from "@/lib/constants";
import { getFeatured, getSavedIds } from "@/lib/queries";

export const dynamic = "force-dynamic";

/** Category rail (Airbnb): one tap into the most common searches. */
const CATEGORIES: { icon: string; label: string; href: string }[] = [
  { icon: "🧸", label: "Nurseries", href: "/schools?type=nursery" },
  { icon: "🎒", label: "Schools", href: "/schools?type=school" },
  { icon: "🌱", label: "Montessori", href: `/schools?board=${encodeURIComponent("Montessori")}` },
  { icon: "📘", label: "CBSE", href: "/schools?board=CBSE" },
  { icon: "📗", label: "ICSE/ISC", href: `/schools?board=${encodeURIComponent("ICSE/ISC")}` },
  { icon: "🌍", label: "IB", href: "/schools?board=IB" },
  { icon: "🎓", label: "IGCSE", href: "/schools?board=IGCSE" },
  { icon: "🏫", label: "State Board", href: `/schools?board=${encodeURIComponent("State Board")}` },
  { icon: "💰", label: FEE_BANDS[0].label.replace(" / yr", ""), href: `/schools?fee=${FEE_BANDS[0].key}` },
  { icon: "✅", label: "Verified only", href: "/schools?verified=1" },
  { icon: "🗺️", label: "Map view", href: "/schools?view=map" },
];

export default async function Home({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const [nurseries, schools, saved] = await Promise.all([
    getFeatured({ type: "nursery", limit: 3 }),
    getFeatured({ type: "school", limit: 3 }),
    getSavedIds(user?.id),
  ]);

  return (
    <>
      {sp.deleted && (
        <div className="bg-brand-50 py-3 text-center text-sm text-brand-900">Your account and reviews have been deleted.</div>
      )}
      <section className="bg-gradient-to-b from-brand-50 to-canvas">
        <div className="container-page py-10 sm:py-14">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm ring-1 ring-brand-100">
            <span aria-hidden className="size-1.5 rounded-full bg-positive-600" /> Every reviewer phone-verified · never identified
          </p>
          <h1 className="max-w-2xl text-3xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">
            Choose your child&apos;s first school with <span className="text-brand-700">honest parent reviews</span>
          </h1>
          <p className="mt-3 max-w-xl text-muted sm:text-lg">
            Compare nurseries and K-12 schools across Indian cities on the things that actually matter to you — fees,
            safety, transport, inclusion and more.
          </p>

          {/* Search pill (Airbnb): Where · Who · What, one row on desktop, a stacked card on phones. */}
          <form
            action="/schools"
            className="mt-7 grid grid-cols-2 gap-1 rounded-3xl border border-line bg-white p-2 shadow-float sm:grid-cols-[1.1fr_1fr_1.4fr_auto] sm:items-center sm:rounded-full sm:p-1.5"
          >
            <div className="rounded-2xl px-4 py-2 transition focus-within:bg-canvas hover:bg-canvas sm:rounded-full">
              <label htmlFor="city" className="block text-xs font-semibold">Where</label>
              <select id="city" name="city" defaultValue="" className="w-full cursor-pointer appearance-none bg-transparent text-sm text-muted focus:outline-none">
                <option value="">All cities</option>
                {CITIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="rounded-2xl px-4 py-2 transition focus-within:bg-canvas hover:bg-canvas sm:rounded-full sm:border-l sm:border-line">
              <label htmlFor="age" className="block text-xs font-semibold">Child&apos;s age</label>
              <select id="age" name="age" defaultValue="" className="w-full cursor-pointer appearance-none bg-transparent text-sm text-muted focus:outline-none">
                <option value="">Any age</option>
                {CHILD_AGES.map((a) => (
                  <option key={a} value={a}>Child is {formatAge(a)} yrs</option>
                ))}
              </select>
            </div>
            <div className="col-span-2 rounded-2xl px-4 py-2 transition focus-within:bg-canvas hover:bg-canvas sm:col-span-1 sm:rounded-full sm:border-l sm:border-line">
              <label htmlFor="q" className="block text-xs font-semibold">School</label>
              <input id="q" name="q" className="w-full bg-transparent text-sm placeholder:text-muted focus:outline-none" placeholder="Name, locality or pincode" />
            </div>
            <button className="btn-primary col-span-2 rounded-2xl py-3 sm:col-span-1 sm:size-12 sm:rounded-full sm:p-0" aria-label="Search">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm10 17-5-5" strokeLinecap="round" />
              </svg>
              <span className="sm:sr-only">Search</span>
            </button>
          </form>

          <nav aria-label="Popular searches" className="no-scrollbar -mx-4 mt-6 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {CATEGORIES.map((c) => (
              <Link
                key={c.label}
                href={c.href}
                className="group flex min-w-[4.75rem] shrink-0 flex-col items-center gap-1 rounded-xl px-2 pt-2 pb-2.5 text-xs font-medium text-muted transition hover:text-ink"
              >
                <span aria-hidden className="text-2xl transition group-hover:-translate-y-0.5 motion-reduce:transform-none">{c.icon}</span>
                <span className="border-b-2 border-transparent pb-0.5 whitespace-nowrap group-hover:border-line-strong">{c.label}</span>
              </Link>
            ))}
          </nav>

          <div className="mt-5">
            <Suspense>
              <ParamChipBar basePath="/schools" label="Rank by what matters most to you" />
            </Suspense>
          </div>
        </div>
      </section>

      <section className="container-page mt-8 space-y-12">
        <Strip title="Top-rated nurseries" href="/schools?type=nursery" items={nurseries} saved={saved} />
        <Strip title="Top-rated schools" href="/schools?type=school" items={schools} saved={saved} />

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ["📱", "Verified, not exposed", "Parents verify with a one-time code. We never show a name, phone or email — just “Verified Parent · Stage · City”."],
            ["⚖️", "Fair to schools too", "Every review is moderated. Schools can dispute a review or post a public reply; reports never silently delete a verified review."],
            ["🎯", "Your priorities, your ranking", "Pick the parameters you care about and we re-rank using a sample-size-adjusted average, so one 5★ review can't game the list."],
          ].map(([icon, t, d]) => (
            <div key={t} className="card p-5">
              <div aria-hidden className="grid size-11 place-items-center rounded-xl bg-brand-50 text-2xl">{icon}</div>
              <h3 className="mt-3 font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-muted">{d}</p>
            </div>
          ))}
        </div>

        <div className="card relative flex flex-col items-start gap-4 overflow-hidden bg-brand-800 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div aria-hidden className="absolute -top-10 -right-10 size-40 rounded-full bg-white/5" />
          <div className="relative">
            <h2 className="text-xl font-semibold">Been through admissions already?</h2>
            <p className="text-brand-100">Your 3-minute review helps the next first-time parent in your city.</p>
            <ol className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-brand-100" aria-label="How a review works">
              {["Pick the school", "Rate what you know", "Verify your phone"].map((s, i) => (
                <li key={s} className="flex items-center gap-1.5">
                  <span aria-hidden className="grid size-5 place-items-center rounded-full bg-white/15 text-[11px] font-bold text-white">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
          <Link href="/reviews/new" className="btn relative bg-white text-brand-800 hover:bg-brand-50">Write a review</Link>
        </div>
      </section>
    </>
  );
}

function Strip({ title, href, items, saved }: { title: string; href: string; items: Awaited<ReturnType<typeof getFeatured>>; saved: Set<string> }) {
  return (
    <div>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="text-xl font-semibold">{title}</h2>
        <Link href={href} className="text-sm font-medium text-brand-700 hover:underline">See all →</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <InstitutionCard key={i.id} inst={i} selectedParams={["overall"]} saved={saved.has(i.id)} />
        ))}
      </div>
    </div>
  );
}
