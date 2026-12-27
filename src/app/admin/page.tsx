import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, Stars } from "@/components/ui";
import { getDb } from "@/db/client";
import { institutionReplies, institutions, reports, reviewRatings, reviews, users } from "@/db/schema";
import { moderateReply, moderateReview, resolveReport } from "@/lib/actions/admin";
import { requireStaff } from "@/lib/auth/session";
import { REPORT_REASONS, cityName, parameter, stageLabel } from "@/lib/constants";
import { firstParam } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Moderation console", robots: { index: false, follow: false } };

const TABS = [
  { key: "queue", label: "Review queue" },
  { key: "reports", label: "Reports & disputes" },
  { key: "replies", label: "School replies" },
  { key: "recent", label: "Recent decisions" },
] as const;

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const staff = await requireStaff();
  const tab = (firstParam((await searchParams).tab) ?? "queue") as (typeof TABS)[number]["key"];
  const db = await getDb();

  const counts = await db
    .select({ status: reviews.status, n: sql<number>`count(*)::int` })
    .from(reviews)
    .groupBy(reviews.status);
  const c = Object.fromEntries(counts.map((x) => [x.status, x.n])) as Record<string, number>;
  const [{ openReports }] = await db.select({ openReports: sql<number>`count(*)::int` }).from(reports).where(eq(reports.status, "open"));
  const [{ pendingReplies }] = await db
    .select({ pendingReplies: sql<number>`count(*)::int` })
    .from(institutionReplies)
    .where(eq(institutionReplies.status, "pending"));

  return (
    <div className="container-page space-y-5 py-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Moderation console</h1>
          <p className="text-sm text-muted">Signed in as <span className="capitalize">{staff.role}</span>. Reviewer phone numbers are never shown here.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ["Flagged", c.flagged ?? 0, "text-orange-700"],
          ["Pending", c.pending ?? 0, "text-amber-700"],
          ["Open reports", openReports, "text-red-700"],
          ["Replies to check", pendingReplies, "text-sky-700"],
          ["Published", c.approved ?? 0, "text-brand-700"],
        ].map(([l, n, cls]) => (
          <div key={l as string} className="card p-4">
            <p className="text-xs text-muted">{l}</p>
            <p className={`text-2xl font-bold ${cls}`}>{n}</p>
          </div>
        ))}
      </div>

      <nav className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Moderation sections">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin?tab=${t.key}`} className={tab === t.key ? "chip-on" : "chip-off"} aria-current={tab === t.key ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "queue" && <Queue />}
      {tab === "reports" && <Reports />}
      {tab === "replies" && <Replies />}
      {tab === "recent" && <Recent />}
    </div>
  );
}

async function Queue() {
  const db = await getDb();
  const rows = await db
    .select({ r: reviews, inst: { name: institutions.name, slug: institutions.slug }, authorCreated: users.createdAt })
    .from(reviews)
    .innerJoin(institutions, eq(institutions.id, reviews.institutionId))
    .innerJoin(users, eq(users.id, reviews.userId))
    .where(inArray(reviews.status, ["flagged", "pending"]))
    // flagged (auto-checks fired / report upheld) first, then oldest first (FIFO SLA)
    .orderBy(sql`case when ${reviews.status} = 'flagged' then 0 else 1 end`, asc(reviews.createdAt))
    .limit(30);
  if (!rows.length) return <EmptyState title="Queue is clear 🎉">New reviews will appear here.</EmptyState>;
  const ratings = await db.select().from(reviewRatings).where(inArray(reviewRatings.reviewId, rows.map((x) => x.r.id)));
  const authorCounts = await db
    .select({ userId: reviews.userId, n: sql<number>`count(*)::int` })
    .from(reviews)
    .where(inArray(reviews.userId, rows.map((x) => x.r.userId)))
    .groupBy(reviews.userId);

  return (
    <div className="space-y-4">
      {rows.map(({ r, inst, authorCreated }) => {
        const flags = r.autoFlags ?? { pii: [], profanity: [], risk: [] };
        const allFlags = [...flags.pii.map((f) => `PII: ${f}`), ...flags.profanity.map((f) => `Profanity: ${f}`), ...flags.risk.map((f) => `Risk: ${f}`)];
        const nByAuthor = authorCounts.find((a) => a.userId === r.userId)?.n ?? 1;
        return (
          <article key={r.id} className={`card p-4 sm:p-5 ${r.status === "flagged" ? "border-orange-300" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-sm text-muted">
                  <Link href={`/schools/${inst.slug}`} className="font-medium text-ink hover:text-brand-700">{inst.name}</Link> · {stageLabel(r.stage)} · {r.reviewerCity && cityName(r.reviewerCity)}
                </p>
                <h3 className="mt-1 flex items-center gap-2 font-semibold"><Stars value={r.overallRating} /> {r.title}</h3>
              </div>
              <span className={`badge ${r.status === "flagged" ? "bg-orange-100 text-orange-900" : "bg-amber-100 text-amber-900"}`}>{r.status}</span>
            </div>
            {allFlags.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5">{allFlags.map((f) => <li key={f} className="badge bg-orange-50 text-orange-900">⚠ {f}</li>)}</ul>
            )}
            {r.moderationNote && <p className="mt-2 text-xs text-orange-800">Note: {r.moderationNote}</p>}
            <p className="mt-3 text-[15px]">{r.summary}</p>
            <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
              {r.pros && <div><dt className="font-medium">Liked</dt><dd className="text-muted">{r.pros}</dd></div>}
              {r.cons && <div><dt className="font-medium">Could improve</dt><dd className="text-muted">{r.cons}</dd></div>}
              {r.advice && <div><dt className="font-medium">Advice</dt><dd className="text-muted">{r.advice}</dd></div>}
            </dl>
            {ratings.some((x) => x.reviewId === r.id && x.comment) && (
              <ul className="mt-2 space-y-1 text-sm">
                {ratings
                  .filter((x) => x.reviewId === r.id && x.comment)
                  .map((x) => (
                    <li key={x.parameterKey}>
                      <span className="font-medium">{parameter(x.parameterKey)?.short} ({x.score}★):</span>{" "}
                      <span className="text-muted">{x.comment}</span>
                    </li>
                  ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-muted">
              Ratings: {ratings.filter((x) => x.reviewId === r.id).map((x) => `${parameter(x.parameterKey)?.short} ${x.score}`).join(" · ")}
              {" · "}Author: verified, account since {authorCreated.toLocaleDateString("en-IN")}, {nByAuthor} review{nByAuthor > 1 ? "s" : ""} total
              {" · "}Submitted {r.createdAt.toLocaleDateString("en-IN")}
            </p>
            <form action={moderateReview} className="mt-3 flex flex-col gap-2 border-t border-line pt-3 sm:flex-row">
              <input type="hidden" name="id" value={r.id} />
              <input name="note" className="input py-2 text-sm" placeholder="Note to author (required context for rejections)" maxLength={500} />
              <div className="flex gap-2">
                <button name="decision" value="approved" className="btn-primary py-2">Approve</button>
                <button name="decision" value="rejected" className="btn-secondary py-2 text-red-700">Reject</button>
                {r.status !== "flagged" && <button name="decision" value="flagged" className="btn-ghost py-2">Escalate</button>}
              </div>
            </form>
          </article>
        );
      })}
    </div>
  );
}

async function Reports() {
  const db = await getDb();
  const rows = await db
    .select({ rep: reports, r: reviews, inst: { name: institutions.name, slug: institutions.slug } })
    .from(reports)
    .innerJoin(reviews, eq(reviews.id, reports.reviewId))
    .innerJoin(institutions, eq(institutions.id, reviews.institutionId))
    .where(eq(reports.status, "open"))
    .orderBy(asc(reports.createdAt))
    .limit(30);
  if (!rows.length) return <EmptyState title="No open reports" />;
  return (
    <div className="space-y-4">
      {rows.map(({ rep, r, inst }) => (
        <article key={rep.id} className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className={`badge ${rep.reporterKind === "institution" ? "bg-sky-100 text-sky-900" : "bg-canvas text-ink"}`}>{rep.reporterKind}</span>
            <span className="badge bg-red-50 text-red-800">{REPORT_REASONS.find((x) => x.key === rep.reason)?.label}</span>
            <span className="text-muted">on review of <Link href={`/schools/${inst.slug}`} className="text-ink hover:text-brand-700">{inst.name}</Link> · {rep.createdAt.toLocaleDateString("en-IN")}</span>
          </div>
          <p className="mt-2 text-[15px]">“{rep.details}”</p>
          {rep.contactEmail && <p className="mt-1 text-xs text-muted">Verify sender: {rep.contactEmail} (not public)</p>}
          <div className="mt-3 rounded-xl bg-canvas p-3 text-sm">
            <p className="font-medium">Reported review (currently {r.status}): {r.title}</p>
            <p className="text-muted">{r.summary}</p>
          </div>
          <form action={resolveReport} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input type="hidden" name="id" value={rep.id} />
            <input name="note" className="input py-2 text-sm" placeholder="Resolution note (audit trail)" maxLength={500} />
            <div className="flex gap-2">
              <button name="outcome" value="upheld" className="btn-secondary py-2 text-orange-800" title="Hides the review and sends it back to the flagged queue">Uphold → re-review</button>
              <button name="outcome" value="dismissed" className="btn-secondary py-2">Dismiss</button>
            </div>
          </form>
        </article>
      ))}
    </div>
  );
}

async function Replies() {
  const db = await getDb();
  const rows = await db
    .select({ rep: institutionReplies, r: reviews, inst: { name: institutions.name } })
    .from(institutionReplies)
    .innerJoin(reviews, eq(reviews.id, institutionReplies.reviewId))
    .innerJoin(institutions, eq(institutions.id, institutionReplies.institutionId))
    .where(eq(institutionReplies.status, "pending"))
    .orderBy(asc(institutionReplies.createdAt));
  if (!rows.length) return <EmptyState title="No school replies waiting" />;
  return (
    <div className="space-y-4">
      {rows.map(({ rep, r, inst }) => (
        <article key={rep.id} className="card p-4 sm:p-5">
          <p className="text-sm text-muted">{inst.name} · as “{rep.responderName}” · verify {rep.contactEmail}</p>
          <p className="mt-2 rounded-xl bg-canvas p-3 text-sm text-muted">Review: {r.title} — {r.summary}</p>
          <p className="mt-2 text-[15px]">{rep.body}</p>
          <form action={moderateReply} className="mt-3 flex gap-2">
            <input type="hidden" name="id" value={rep.id} />
            <button name="decision" value="approved" className="btn-primary py-2">Publish reply</button>
            <button name="decision" value="rejected" className="btn-secondary py-2">Reject</button>
          </form>
        </article>
      ))}
    </div>
  );
}

async function Recent() {
  const db = await getDb();
  const rows = await db
    .select({ r: reviews, name: institutions.name })
    .from(reviews)
    .innerJoin(institutions, eq(institutions.id, reviews.institutionId))
    .where(and(inArray(reviews.status, ["approved", "rejected"]), sql`${reviews.moderatedAt} is not null`))
    .orderBy(desc(reviews.moderatedAt))
    .limit(20);
  return (
    <div className="card divide-y divide-line">
      {rows.map(({ r, name }) => (
        <div key={r.id} className="flex items-center justify-between gap-2 p-3 text-sm">
          <span className="min-w-0 truncate"><strong>{name}</strong> — {r.title}</span>
          <span className={`badge ${r.status === "approved" ? "bg-brand-100 text-brand-800" : "bg-red-100 text-red-800"}`}>{r.status}</span>
        </div>
      ))}
    </div>
  );
}
