import Link from "next/link";
import { Suspense } from "react";
import { InstitutionCard } from "@/components/InstitutionCard";
import { ParamChipBar } from "@/components/ParamChipBar";
import { getCurrentUser } from "@/lib/auth/session";
import { BOARDS, CHILD_AGES, CITIES, FEE_BANDS, formatAge } from "@/lib/constants";
import { getFeatured, getSavedIds } from "@/lib/queries";

export const dynamic = "force-dynamic";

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
        <div className="container-page py-10 sm:py-16">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm">
            <span aria-hidden>🛡️</span> Every reviewer phone-verified · never identified
          </p>
          <h1 className="max-w-2xl text-3xl leading-tight font-bold tracking-tight sm:text-5xl">
            Choose your child&apos;s first school with <span className="text-brand-700">honest parent reviews</span>
          </h1>
          <p className="mt-3 max-w-xl text-muted sm:text-lg">
            Compare nurseries and K-12 schools across Indian cities on the things that actually matter to you — fees,
            safety, transport, inclusion and more.
          </p>

          <form action="/schools" className="card mt-6 grid grid-cols-2 gap-2 p-2 sm:grid-cols-[1fr_170px_170px_auto] sm:p-2">
            <label className="sr-only" htmlFor="q">School name, locality or pincode</label>
            <input id="q" name="q" className="input col-span-2 border-0 focus:ring-0 sm:col-span-1" placeholder="School name, locality or pincode" />
            <label className="sr-only" htmlFor="city">City</label>
            <select id="city" name="city" className="input" defaultValue="">
              <option value="">All cities</option>
              {CITIES.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="age">Child&apos;s age</label>
            <select id="age" name="age" className="input" defaultValue="">
              <option value="">Child&apos;s age (any)</option>
              {CHILD_AGES.map((a) => (
                <option key={a} value={a}>Child is {formatAge(a)} yrs</option>
              ))}
            </select>
            <button className="btn-primary col-span-2 sm:col-span-1">Search</button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <Link className="chip-off" href="/schools?type=nursery">🧸 Nurseries</Link>
            <Link className="chip-off" href="/schools?type=school">🎒 Schools</Link>
            {BOARDS.slice(0, 5).map((b) => (
              <Link key={b} className="chip-off" href={`/schools?board=${encodeURIComponent(b)}`}>{b}</Link>
            ))}
            <Link className="chip-off" href={`/schools?fee=${FEE_BANDS[1].key}`}>Under ₹1L / yr</Link>
          </div>

          <div className="mt-6">
            <Suspense>
              <ParamChipBar basePath="/schools" label="Rank by what matters most to you" />
            </Suspense>
          </div>
        </div>
      </section>

      <section className="container-page mt-8 space-y-10">
        <Strip title="Top-rated nurseries" href="/schools?type=nursery" items={nurseries} saved={saved} />
        <Strip title="Top-rated schools" href="/schools?type=school" items={schools} saved={saved} />

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ["📱", "Verified, not exposed", "Parents verify with a one-time code. We never show a name, phone or email — just “Verified Parent · Stage · City”."],
            ["⚖️", "Fair to schools too", "Every review is moderated. Schools can dispute a review or post a public reply; reports never silently delete a verified review."],
            ["🎯", "Your priorities, your ranking", "Pick the parameters you care about and we re-rank using a sample-size-adjusted average, so one 5★ review can't game the list."],
          ].map(([icon, t, d]) => (
            <div key={t} className="card p-5">
              <div className="text-2xl" aria-hidden>{icon}</div>
              <h3 className="mt-2 font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-muted">{d}</p>
            </div>
          ))}
        </div>

        <div className="card flex flex-col items-start gap-3 bg-brand-800 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Been through admissions already?</h2>
            <p className="text-brand-100">Your 3-minute review helps the next first-time parent in your city.</p>
          </div>
          <Link href="/reviews/new" className="btn bg-white text-brand-800 hover:bg-brand-50">Write a review</Link>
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
      <div className="grid gap-4 md:grid-cols-3">
        {items.map((i) => (
          <InstitutionCard key={i.id} inst={i} selectedParams={["overall"]} saved={saved.has(i.id)} />
        ))}
      </div>
    </div>
  );
}
