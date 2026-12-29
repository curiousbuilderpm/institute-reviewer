import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { DeleteAccountForm, DeleteReviewButton, ProfileForm } from "@/components/AccountForms";
import { SpotArt } from "@/components/illustrations";
import { EmptyState, InstitutionCover, Stars, StatusBadge, type Tone } from "@/components/ui";
import { getDb } from "@/db/client";
import { consents, institutions, reviews, savedInstitutions } from "@/db/schema";
import { logout } from "@/lib/actions/auth";
import { requireUser } from "@/lib/auth/session";
import { cityName } from "@/lib/constants";
import { maskPhone } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My account", robots: { index: false } };

const STATUS: Record<string, { label: string; tone: Tone; help: string }> = {
  pending: { label: "In moderation", tone: "caution", help: "Usually reviewed within 48 hours." },
  flagged: { label: "Under closer review", tone: "caution", help: "A moderator is checking details (e.g. personal info or allegations)." },
  approved: { label: "Published", tone: "positive", help: "Live on the institution page." },
  rejected: { label: "Not published", tone: "critical", help: "Didn't meet our guidelines." },
};

export default async function MePage({ searchParams }: PageProps<"/me">) {
  const user = await requireUser("/me");
  const sp = await searchParams;
  const db = await getDb();
  const [mine, saved, consentRows] = await Promise.all([
    db
      .select({ r: reviews, name: institutions.name, slug: institutions.slug })
      .from(reviews)
      .innerJoin(institutions, eq(institutions.id, reviews.institutionId))
      .where(eq(reviews.userId, user.id))
      .orderBy(desc(reviews.createdAt)),
    db
      .select({ i: institutions })
      .from(savedInstitutions)
      .innerJoin(institutions, eq(institutions.id, savedInstitutions.institutionId))
      .where(eq(savedInstitutions.userId, user.id))
      .orderBy(desc(savedInstitutions.createdAt)),
    db.select().from(consents).where(eq(consents.userId, user.id)).orderBy(desc(consents.createdAt)).limit(10),
  ]);

  return (
    <div className="container-page max-w-4xl space-y-6 py-6">
      {sp.submitted && (
        <div className="card border-brand-200 bg-brand-50 p-4 text-sm text-brand-900" role="status">
          ✅ Thank you! Your review was submitted for moderation.
          {sp.redacted && " We removed some personal details (like phone numbers) to protect your privacy."}
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">My account</h1>
          <p className="text-sm text-muted">
            ✓ Verified {maskPhone(user.phoneE164)} · {user.role !== "parent" ? <span className="font-semibold capitalize">{user.role} · </span> : null}
            member since {user.createdAt.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
          </p>
        </div>
        <form action={logout}><button className="btn-secondary">Sign out</button></form>
      </div>

      <section className="card p-5">
        <h2 className="text-lg font-semibold">My reviews</h2>
        <div className="mt-3 space-y-3">
          {mine.length === 0 ? (
            <EmptyState bare art="reviews" title="You haven't written a review yet" action={<Link href="/reviews/new" className="btn-primary">Write your first review</Link>} />
          ) : (
            mine.map(({ r, name, slug }) => (
              <div key={r.id} className="flex flex-col gap-2 rounded-xl border border-line p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium"><Link href={`/schools/${slug}`} className="hover:text-brand-700">{name}</Link></p>
                  <p className="flex items-center gap-2 text-sm text-muted"><Stars value={r.overallRating} /> {r.title}</p>
                  <p className="text-xs text-muted">{STATUS[r.status].help}{r.status === "rejected" && r.moderationNote ? ` Reason: ${r.moderationNote}` : ""}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</StatusBadge>
                  <Link href={`/reviews/new?institution=${slug}`} className="text-xs font-medium text-brand-700 hover:underline">Edit</Link>
                  <DeleteReviewButton id={r.id} />
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-semibold">Saved shortlist</h2>
        {saved.length === 0 ? (
          <div className="mt-3 flex items-center gap-4 rounded-xl bg-canvas p-3">
            <SpotArt kind="saved" className="size-16 shrink-0" />
            <div className="text-sm">
              <p className="font-medium">Your shortlist is empty</p>
              <p className="text-muted">Tap ♡ on any nursery or school to keep it here, then compare them side by side.</p>
              <Link href="/schools" className="mt-1 inline-block font-semibold text-brand-700 hover:underline">Browse nurseries & schools →</Link>
            </div>
          </div>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {saved.map(({ i }) => (
              <li key={i.id} className="flex items-center gap-3 rounded-xl border border-line p-3 text-sm">
                <InstitutionCover slug={i.slug} name={i.name} type={i.type} className="size-10 shrink-0 rounded-lg" initials={false} />
                <div className="min-w-0">
                  <Link href={`/schools/${i.slug}`} className="font-medium hover:text-brand-700">{i.name}</Link>
                  <p className="text-muted">{i.locality}, {cityName(i.city)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        {saved.length > 1 && (
          <Link href={`/compare?s=${saved.slice(0, 3).map(({ i }) => i.slug).join(",")}`} className="btn-secondary mt-3">Compare my shortlist</Link>
        )}
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-semibold">Profile</h2>
        <div className="mt-3"><ProfileForm email={user.email} city={user.city} /></div>
      </section>

      <section className="card space-y-4 p-5" id="privacy">
        <h2 className="text-lg font-semibold">Privacy & your data</h2>
        <p className="text-sm text-muted">
          Under India&apos;s DPDP Act you can access, correct and erase your personal data and withdraw consent at any time.
        </p>
        <div className="flex flex-wrap gap-2">
          <a href="/api/me/export" className="btn-secondary">⬇ Download my data (JSON)</a>
          <Link href="/privacy#cookies" className="btn-secondary">Cookie & storage settings</Link>
        </div>
        <details className="text-sm">
          <summary className="cursor-pointer text-muted">Consent history ({consentRows.length})</summary>
          <ul className="mt-2 space-y-1">
            {consentRows.map((c) => (
              <li key={c.id} className="flex justify-between gap-2 border-b border-line py-1">
                <span>{c.purpose.replaceAll("_", " ")} — {c.granted ? "granted" : "withdrawn"}</span>
                <span className="text-muted">{c.createdAt.toLocaleDateString("en-IN")} · v{c.policyVersion}</span>
              </li>
            ))}
          </ul>
        </details>
        <div className="rounded-xl border border-red-200 bg-red-50/50 p-4"><DeleteAccountForm /></div>
      </section>
    </div>
  );
}
