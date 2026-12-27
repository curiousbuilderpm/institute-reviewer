import "server-only";
import { and, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db/client";
import { institutionReplies, institutions, reviewRatings, reviews, savedInstitutions, type Institution } from "@/db/schema";
import { BOARDS, FEE_BANDS, INSTITUTION_TYPES } from "./constants";
import { round1, weightedScore, type ParamAgg } from "./scoring";
import { pickSnippets, type Snippet } from "./snippets";
import type { DirectoryQuery } from "./validation";

export type Aggregates = {
  params: Partial<Record<string, ParamAgg>>;
  reviewCount: number;
  recommendPct: number | null;
};

export type ListedInstitution = Institution & {
  agg: Aggregates;
  match: { score: number | null; coverage: number };
};

/** Approved-only aggregates per institution and parameter. */
export async function getAggregates(ids: string[]): Promise<Map<string, Aggregates>> {
  const out = new Map<string, Aggregates>();
  for (const id of ids) out.set(id, { params: {}, reviewCount: 0, recommendPct: null });
  if (!ids.length) return out;
  const db = await getDb();
  const [paramRows, reviewRows] = await Promise.all([
    db
      .select({
        institutionId: reviews.institutionId,
        key: reviewRatings.parameterKey,
        avg: sql<number>`avg(${reviewRatings.score})::float`,
        count: sql<number>`count(*)::int`,
      })
      .from(reviewRatings)
      .innerJoin(reviews, eq(reviews.id, reviewRatings.reviewId))
      .where(and(eq(reviews.status, "approved"), inArray(reviews.institutionId, ids)))
      .groupBy(reviews.institutionId, reviewRatings.parameterKey),
    db
      .select({
        institutionId: reviews.institutionId,
        count: sql<number>`count(*)::int`,
        recommend: sql<number>`avg(case when ${reviews.wouldRecommend} then 1 else 0 end)::float`,
      })
      .from(reviews)
      .where(and(eq(reviews.status, "approved"), inArray(reviews.institutionId, ids)))
      .groupBy(reviews.institutionId),
  ]);
  for (const r of paramRows) out.get(r.institutionId)!.params[r.key] = { avg: round1(r.avg), count: r.count };
  for (const r of reviewRows) {
    const a = out.get(r.institutionId)!;
    a.reviewCount = r.count;
    a.recommendPct = Math.round(r.recommend * 100);
  }
  return out;
}

function textSearch(q: string): SQL | undefined {
  const terms = q
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1)
    .slice(0, 6);
  if (!terms.length) return undefined;
  const tsq = terms.map((t) => `${t}:*`).join(" & ");
  return or(sql`${institutions.search} @@ to_tsquery('simple', ${tsq})`, ilike(institutions.name, `%${q}%`));
}

export type Facets = {
  type: Record<string, number>;
  board: Record<string, number>;
  fee: Record<string, number>;
  verified: number;
};

/**
 * Directory search.
 * SQL narrows by location + text (the selective, indexed filters); facet
 * counting, parameter-weighted scoring and sorting happen in memory over that
 * set. Fine for a city-sized catalogue (low thousands). Scale path: a
 * materialised `institution_param_stats` view + SQL facets, or Typesense.
 */
export async function searchInstitutions(q: DirectoryQuery, pageSize = 12) {
  const db = await getDb();
  const where: SQL[] = [];
  if (q.city) where.push(eq(institutions.city, q.city));
  if (q.q) {
    const t = textSearch(q.q);
    if (t) where.push(t);
  }
  const base = await db
    .select()
    .from(institutions)
    .where(where.length ? and(...where) : undefined)
    .limit(2000);

  const admitsAge = (i: Institution) =>
    q.age === undefined ||
    i.ageMinYears === null ||
    i.ageMaxYears === null ||
    (i.ageMinYears <= q.age && q.age <= i.ageMaxYears);
  const matches = (i: Institution, skip?: "type" | "board" | "fee" | "verified") =>
    admitsAge(i) &&
    (skip === "type" || !q.type || i.type === q.type) &&
    (skip === "board" || !q.board || i.boards.includes(q.board)) &&
    (skip === "fee" || !q.fee || i.feeBand === q.fee) &&
    (skip === "verified" || !q.verified || i.verificationStatus !== "unverified");

  // Disjunctive facets: each facet's counts ignore its own selection.
  const facets: Facets = {
    type: Object.fromEntries(INSTITUTION_TYPES.map((t) => [t, 0])),
    board: Object.fromEntries(BOARDS.map((b) => [b, 0])),
    fee: Object.fromEntries(FEE_BANDS.map((f) => [f.key, 0])),
    verified: 0,
  };
  for (const i of base) {
    if (matches(i, "type")) facets.type[i.type]++;
    if (matches(i, "board")) for (const b of i.boards) if (b in facets.board) facets.board[b]++;
    if (matches(i, "fee")) facets.fee[i.feeBand]++;
    if (matches(i, "verified") && i.verificationStatus !== "unverified") facets.verified++;
  }

  const filtered = base.filter((i) => matches(i));
  const aggs = await getAggregates(filtered.map((i) => i.id));
  const selected = q.params.length ? q.params : ["overall"];
  const rows: ListedInstitution[] = filtered.map((i) => {
    const agg = aggs.get(i.id)!;
    return { ...i, agg, match: weightedScore(agg.params, selected) };
  });

  const sort = q.sort ?? "match";
  rows.sort((a, b) => {
    if (sort === "name") return a.name.localeCompare(b.name);
    if (sort === "reviews") return b.agg.reviewCount - a.agg.reviewCount;
    if (sort === "rating") return (b.agg.params.overall?.avg ?? 0) - (a.agg.params.overall?.avg ?? 0);
    return (b.match.score ?? -1) - (a.match.score ?? -1) || b.agg.reviewCount - a.agg.reviewCount;
  });

  const page = q.page ?? 1;
  return {
    total: rows.length,
    page,
    pageCount: Math.max(1, Math.ceil(rows.length / pageSize)),
    results: rows.slice((page - 1) * pageSize, page * pageSize),
    facets,
  };
}

export async function getFeatured(opts: { type?: "nursery" | "school"; city?: string; limit?: number }) {
  const { results } = await searchInstitutions(
    { params: ["overall"], type: opts.type, city: opts.city, sort: "match" } as DirectoryQuery,
    opts.limit ?? 4,
  );
  return results;
}

export async function getInstitutionBySlug(slug: string) {
  const db = await getDb();
  return db.query.institutions.findFirst({ where: eq(institutions.slug, slug) });
}

export async function getInstitutionsBySlugs(slugs: string[]) {
  if (!slugs.length) return [];
  const db = await getDb();
  const rows = await db.select().from(institutions).where(inArray(institutions.slug, slugs));
  const aggs = await getAggregates(rows.map((r) => r.id));
  return slugs
    .map((s) => rows.find((r) => r.slug === s))
    .filter((r): r is Institution => !!r)
    .map((r) => ({ ...r, agg: aggs.get(r.id)! }));
}

export async function getApprovedReviews(institutionId: string, filter: { stage?: string; board?: string }) {
  const db = await getDb();
  const conds: SQL[] = [eq(reviews.institutionId, institutionId), eq(reviews.status, "approved")];
  if (filter.stage) conds.push(sql`${reviews.stage} = ${filter.stage}`);
  if (filter.board) conds.push(eq(reviews.board, filter.board));
  const rows = await db
    .select({
      review: reviews,
      reply: institutionReplies,
    })
    .from(reviews)
    .leftJoin(
      institutionReplies,
      and(eq(institutionReplies.reviewId, reviews.id), eq(institutionReplies.status, "approved")),
    )
    .where(and(...conds))
    .orderBy(desc(reviews.createdAt))
    .limit(100);
  const ids = rows.map((r) => r.review.id);
  const ratings = ids.length
    ? await db.select().from(reviewRatings).where(inArray(reviewRatings.reviewId, ids))
    : [];
  // Public projection: NEVER include userId, phone, moderation notes or auto flags.
  return rows.map(({ review: r, reply }) => ({
    id: r.id,
    overallRating: r.overallRating,
    wouldRecommend: r.wouldRecommend,
    stage: r.stage,
    cohortYear: r.cohortYear,
    board: r.board,
    title: r.title,
    summary: r.summary,
    pros: r.pros,
    cons: r.cons,
    advice: r.advice,
    reviewerCity: r.reviewerCity,
    createdAt: r.createdAt,
    ratings: ratings.filter((x) => x.reviewId === r.id && x.parameterKey !== "overall"),
    reply: reply ? { body: reply.body, responderName: reply.responderName, createdAt: reply.createdAt } : null,
  }));
}
export type PublicReview = Awaited<ReturnType<typeof getApprovedReviews>>[number];

export async function getSavedIds(userId: string | undefined) {
  if (!userId) return new Set<string>();
  const db = await getDb();
  const rows = await db
    .select({ id: savedInstitutions.institutionId })
    .from(savedInstitutions)
    .where(eq(savedInstitutions.userId, userId));
  return new Set(rows.map((r) => r.id));
}

export async function institutionOptions() {
  const db = await getDb();
  return db
    .select({ id: institutions.id, name: institutions.name, slug: institutions.slug, city: institutions.city, locality: institutions.locality, type: institutions.type, boards: institutions.boards })
    .from(institutions)
    .orderBy(institutions.name);
}

export type CardSnippet = Snippet & { reviewId: string };

/**
 * FB-004: per institution, up to `limit` snippets about each requested topic,
 * from approved reviews only and from public fields only (never moderation
 * notes or flags). Returns Map<institutionId, Map<parameterKey, snippets>>.
 */
export async function getTopicSnippets(institutionIds: string[], keys: string[], limit = 2) {
  const out = new Map<string, Map<string, CardSnippet[]>>();
  if (!institutionIds.length || !keys.length) return out;
  const db = await getDb();
  const rows = await db
    .select({
      id: reviews.id,
      institutionId: reviews.institutionId,
      summary: reviews.summary,
      pros: reviews.pros,
      cons: reviews.cons,
      advice: reviews.advice,
    })
    .from(reviews)
    .where(and(eq(reviews.status, "approved"), inArray(reviews.institutionId, institutionIds)))
    .orderBy(desc(reviews.createdAt));
  const ratings = rows.length
    ? await db
        .select({ reviewId: reviewRatings.reviewId, parameterKey: reviewRatings.parameterKey, score: reviewRatings.score, comment: reviewRatings.comment })
        .from(reviewRatings)
        .where(and(inArray(reviewRatings.reviewId, rows.map((r) => r.id)), inArray(reviewRatings.parameterKey, keys)))
    : [];
  const byReview = new Map<string, typeof ratings>();
  for (const r of ratings) byReview.set(r.reviewId, [...(byReview.get(r.reviewId) ?? []), r]);
  for (const id of institutionIds) {
    const mine = rows.filter((r) => r.institutionId === id).map((r) => ({ ...r, ratings: byReview.get(r.id) ?? [] }));
    out.set(id, new Map(keys.map((k) => [k, pickSnippets(mine, k, limit)])));
  }
  return out;
}
