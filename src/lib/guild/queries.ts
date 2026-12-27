import "server-only";
import { and, desc, eq, gte, ilike, inArray, lt, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db/client";
import {
  guildBookmarks,
  guildClubMembers,
  guildClubs,
  guildComments,
  guildPosts,
  guildProfiles,
  guildReactions,
  institutions,
  type GuildPost,
  type GuildProfile,
} from "@/db/schema";
import { getAggregates } from "@/lib/queries";
import { GUILD_REPORT_HIDE_THRESHOLD, type GuildPostType, type GuildReaction } from "./constants";
import { engagementScore } from "./format";
import type { GuildQuery } from "./validation";

export type InstitutionMini = {
  id: string;
  slug: string;
  name: string;
  type: string;
  city: string;
  locality: string;
  verificationStatus: string;
  rating: number | null;
  reviewCount: number;
};

export type PostView = {
  id: string;
  postType: GuildPostType;
  title: string;
  body: string;
  roleTag: string | null;
  status: GuildPost["status"];
  createdAt: Date;
  city: string | null;
  tags: string[];
  linkUrl: string | null;
  metadata: Record<string, unknown>;
  author: { id: string; name: string; headline: string | null; persona: string | null };
  club: { slug: string; name: string; icon: string } | null;
  institution: InstitutionMini | null;
  reactions: { total: number; byType: Partial<Record<GuildReaction, number>> };
  commentCount: number;
  viewerReaction: GuildReaction | null;
  viewerSaved: boolean;
  isMine: boolean;
};

/** Public visibility: published and not hidden by reports. Authors also see their own held posts. */
function visible(viewer: GuildProfile | null): SQL {
  const pub = and(eq(guildPosts.status, "published"), lt(guildPosts.reportCount, GUILD_REPORT_HIDE_THRESHOLD))!;
  return viewer ? or(pub, and(eq(guildPosts.authorId, viewer.id), eq(guildPosts.status, "flagged")))! : pub;
}

export async function institutionMinis(ids: string[]): Promise<Map<string, InstitutionMini>> {
  const out = new Map<string, InstitutionMini>();
  const uniq = [...new Set(ids)];
  if (!uniq.length) return out;
  const db = await getDb();
  const rows = await db.select().from(institutions).where(inArray(institutions.id, uniq));
  const aggs = await getAggregates(uniq);
  for (const r of rows) {
    const a = aggs.get(r.id);
    out.set(r.id, {
      id: r.id,
      slug: r.slug,
      name: r.name,
      type: r.type,
      city: r.city,
      locality: r.locality,
      verificationStatus: r.verificationStatus,
      rating: a?.params.overall?.avg ?? null,
      reviewCount: a?.reviewCount ?? 0,
    });
  }
  return out;
}

async function counts(postIds: string[]) {
  const db = await getDb();
  if (!postIds.length)
    return { reactions: new Map<string, PostView["reactions"]>(), comments: new Map<string, number>() };
  const [r, c] = await Promise.all([
    db
      .select({ postId: guildReactions.postId, type: guildReactions.type, n: sql<number>`count(*)::int` })
      .from(guildReactions)
      .where(inArray(guildReactions.postId, postIds))
      .groupBy(guildReactions.postId, guildReactions.type),
    db
      .select({ postId: guildComments.postId, n: sql<number>`count(*)::int` })
      .from(guildComments)
      .where(and(inArray(guildComments.postId, postIds), eq(guildComments.status, "published")))
      .groupBy(guildComments.postId),
  ]);
  const reactions = new Map<string, PostView["reactions"]>();
  for (const x of r) {
    const cur = reactions.get(x.postId) ?? { total: 0, byType: {} };
    cur.total += x.n;
    cur.byType[x.type] = x.n;
    reactions.set(x.postId, cur);
  }
  return { reactions, comments: new Map(c.map((x) => [x.postId, x.n])) };
}

/** Turns post rows into display-ready views (author, club, institution, counts, viewer state). */
export async function hydrate(rows: GuildPost[], viewer: GuildProfile | null): Promise<PostView[]> {
  if (!rows.length) return [];
  const db = await getDb();
  const ids = rows.map((r) => r.id);
  const [authors, clubs, insts, cnt, mine, saved] = await Promise.all([
    db
      .select()
      .from(guildProfiles)
      .where(inArray(guildProfiles.id, [...new Set(rows.map((r) => r.authorId))])),
    db.select().from(guildClubs),
    institutionMinis(rows.map((r) => r.institutionId).filter((x): x is string => !!x)),
    counts(ids),
    viewer
      ? db
          .select()
          .from(guildReactions)
          .where(and(eq(guildReactions.profileId, viewer.id), inArray(guildReactions.postId, ids)))
      : Promise.resolve([]),
    viewer
      ? db
          .select()
          .from(guildBookmarks)
          .where(and(eq(guildBookmarks.profileId, viewer.id), inArray(guildBookmarks.postId, ids)))
      : Promise.resolve([]),
  ]);
  return rows.map((r) => {
    const a = authors.find((x) => x.id === r.authorId);
    const club = clubs.find((c) => c.slug === r.clubSlug);
    return {
      id: r.id,
      postType: r.postType,
      title: r.title,
      body: r.body,
      roleTag: r.roleTag,
      status: r.status,
      createdAt: r.createdAt,
      city: r.city,
      tags: r.tags,
      linkUrl: r.linkUrl,
      metadata: r.metadata,
      author: {
        id: r.authorId,
        name: r.authorDisplayName,
        headline: a?.headline ?? null,
        persona: r.roleTag ?? a?.personaTag ?? null,
      },
      club: club ? { slug: club.slug, name: club.name, icon: club.icon } : null,
      institution: r.institutionId ? (insts.get(r.institutionId) ?? null) : null,
      reactions: cnt.reactions.get(r.id) ?? { total: 0, byType: {} },
      commentCount: cnt.comments.get(r.id) ?? 0,
      viewerReaction: mine.find((m) => m.postId === r.id)?.type ?? null,
      viewerSaved: saved.some((s) => s.postId === r.id),
      isMine: !!viewer && viewer.id === r.authorId,
    };
  });
}

export type ListOptions = {
  query: GuildQuery;
  viewer: GuildProfile | null;
  /** Restricts to these types (a sub-view); the `type` chip narrows within it. */
  types?: GuildPostType[];
  clubSlug?: string;
  authorId?: string;
  savedBy?: string;
  pageSize?: number;
};

/**
 * The feed. SQL does the selective filtering; "Most engaged" scoring and
 * pagination happen in memory over the newest 400 candidates, which is fine
 * for V1 volumes. Scale path: a materialised post_stats table + keyset paging.
 */
export async function listPosts(o: ListOptions) {
  const db = await getDb();
  const q = o.query;
  const pageSize = o.pageSize ?? 10;
  const conds: SQL[] = [visible(o.viewer)];

  let types = o.types;
  if (q.sort === "jobs") types = (types ?? ["job", "tuition"]).filter((t) => t === "job" || t === "tuition");
  if (q.sort === "celebrations") types = (types ?? ["celebration"]).filter((t) => t === "celebration");
  if (q.kind) types = [q.kind];
  if (q.type) types = types ? types.filter((t) => t === q.type) : [q.type];
  if (types) {
    if (!types.length) return { posts: [], total: 0, page: 1, pageCount: 1 };
    conds.push(inArray(guildPosts.postType, types));
  }
  if (o.clubSlug) conds.push(eq(guildPosts.clubSlug, o.clubSlug));
  if (o.authorId) conds.push(eq(guildPosts.authorId, o.authorId));
  if (o.savedBy) {
    conds.push(
      inArray(
        guildPosts.id,
        db.select({ id: guildBookmarks.postId }).from(guildBookmarks).where(eq(guildBookmarks.profileId, o.savedBy)),
      ),
    );
  }
  if (q.city) conds.push(eq(guildPosts.city, q.city));
  if (q.institution) {
    const inst = await db.query.institutions.findFirst({
      where: eq(institutions.slug, q.institution),
      columns: { id: true },
    });
    if (!inst) return { posts: [], total: 0, page: 1, pageCount: 1 };
    conds.push(eq(guildPosts.institutionId, inst.id));
  }
  if (q.q) {
    const like = `%${q.q.replace(/[%_]/g, "")}%`;
    conds.push(
      or(
        ilike(guildPosts.title, like),
        ilike(guildPosts.body, like),
        sql`array_to_string(${guildPosts.tags}, ' ') ilike ${like}`,
        sql`${guildPosts.metadata}::text ilike ${like}`,
      )!,
    );
  }
  if (q.mode) conds.push(sql`${guildPosts.metadata}->>'mode' = ${q.mode}`);
  if (q.subject) {
    const like = `%${q.subject.replace(/[%_]/g, "")}%`;
    conds.push(
      or(
        sql`${guildPosts.metadata}->>'subjects' ilike ${like}`,
        sql`${guildPosts.metadata}->>'role' ilike ${like}`,
        ilike(guildPosts.title, like),
      )!,
    );
  }

  const rows = await db
    .select()
    .from(guildPosts)
    .where(and(...conds))
    .orderBy(desc(guildPosts.createdAt))
    .limit(400);

  let ordered = rows;
  if (q.sort === "engaged") {
    const c = await counts(rows.map((r) => r.id));
    const now = Date.now();
    const score = (r: GuildPost) =>
      engagementScore(
        c.reactions.get(r.id)?.total ?? 0,
        c.comments.get(r.id) ?? 0,
        (now - r.createdAt.getTime()) / 3600_000,
      );
    ordered = [...rows].sort((a, b) => score(b) - score(a) || b.createdAt.getTime() - a.createdAt.getTime());
  }
  const page = Math.min(q.page ?? 1, Math.max(1, Math.ceil(ordered.length / pageSize)));
  const slice = ordered.slice((page - 1) * pageSize, page * pageSize);
  return {
    posts: await hydrate(slice, o.viewer),
    total: ordered.length,
    page,
    pageCount: Math.max(1, Math.ceil(ordered.length / pageSize)),
  };
}

export async function getPost(id: string, viewer: GuildProfile | null) {
  const db = await getDb();
  const row = await db.query.guildPosts.findFirst({ where: and(eq(guildPosts.id, id), visible(viewer)) });
  if (!row) return null;
  const [post] = await hydrate([row], viewer);
  return post;
}

export type CommentView = {
  id: string;
  parentId: string | null;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: Date;
  status: string;
  isMine: boolean;
  replies: CommentView[];
};

export async function getComments(postId: string, viewer: GuildProfile | null): Promise<CommentView[]> {
  const db = await getDb();
  const pub = and(eq(guildComments.status, "published"), lt(guildComments.reportCount, GUILD_REPORT_HIDE_THRESHOLD))!;
  const rows = await db
    .select()
    .from(guildComments)
    .where(and(eq(guildComments.postId, postId), viewer ? or(pub, eq(guildComments.authorId, viewer.id)) : pub))
    .orderBy(guildComments.createdAt)
    .limit(300);
  const view = (r: (typeof rows)[number]): CommentView => ({
    id: r.id,
    parentId: r.parentId,
    authorId: r.authorId,
    authorName: r.authorDisplayName,
    body: r.body,
    createdAt: r.createdAt,
    status: r.status,
    isMine: !!viewer && viewer.id === r.authorId,
    replies: [],
  });
  const top = rows.filter((r) => !r.parentId).map(view);
  for (const r of rows.filter((x) => x.parentId)) top.find((t) => t.id === r.parentId)?.replies.push(view(r));
  return top;
}

export async function getClubs(viewer: GuildProfile | null) {
  const db = await getDb();
  const [clubs, members, posts, mine] = await Promise.all([
    db.select().from(guildClubs).orderBy(guildClubs.createdAt),
    db
      .select({ slug: guildClubMembers.clubSlug, n: sql<number>`count(*)::int` })
      .from(guildClubMembers)
      .groupBy(guildClubMembers.clubSlug),
    db
      .select({ slug: guildPosts.clubSlug, n: sql<number>`count(*)::int` })
      .from(guildPosts)
      .where(eq(guildPosts.status, "published"))
      .groupBy(guildPosts.clubSlug),
    viewer ? db.select().from(guildClubMembers).where(eq(guildClubMembers.profileId, viewer.id)) : Promise.resolve([]),
  ]);
  return clubs.map((c) => ({
    ...c,
    memberCount: members.find((m) => m.slug === c.slug)?.n ?? 0,
    postCount: posts.find((p) => p.slug === c.slug)?.n ?? 0,
    joined: mine.some((m) => m.clubSlug === c.slug),
  }));
}
export type ClubView = Awaited<ReturnType<typeof getClubs>>[number];

export async function getClubMembers(slug: string, limit = 12) {
  const db = await getDb();
  return db
    .select({
      id: guildProfiles.id,
      name: guildProfiles.displayName,
      persona: guildProfiles.personaTag,
      headline: guildProfiles.headline,
    })
    .from(guildClubMembers)
    .innerJoin(guildProfiles, eq(guildProfiles.id, guildClubMembers.profileId))
    .where(eq(guildClubMembers.clubSlug, slug))
    .orderBy(desc(guildClubMembers.joinedAt))
    .limit(limit);
}

export async function getProfile(id: string, viewer: GuildProfile | null) {
  const db = await getDb();
  const p = await db.query.guildProfiles.findFirst({ where: eq(guildProfiles.id, id) });
  if (!p) return null;
  const [clubs, recent, insts, stats] = await Promise.all([
    db
      .select({ slug: guildClubs.slug, name: guildClubs.name, icon: guildClubs.icon })
      .from(guildClubMembers)
      .innerJoin(guildClubs, eq(guildClubs.slug, guildClubMembers.clubSlug))
      .where(eq(guildClubMembers.profileId, id)),
    listPosts({ query: {}, viewer, authorId: id, pageSize: 5 }),
    institutionMinis(p.institutionId ? [p.institutionId] : []),
    db
      .select({ type: guildPosts.postType, n: sql<number>`count(*)::int` })
      .from(guildPosts)
      .where(and(eq(guildPosts.authorId, id), eq(guildPosts.status, "published")))
      .groupBy(guildPosts.postType),
  ]);
  // Job / tuition tags: what this person offers or hires for, from their own listings.
  const listings = recent.posts.filter((x) => x.postType === "job" || x.postType === "tuition");
  const offerTags = [
    ...new Set(
      listings.flatMap((x) => [
        ...(typeof x.metadata.subjects === "string" ? x.metadata.subjects.split(/[,/]/) : []),
        ...(typeof x.metadata.role === "string" ? [x.metadata.role] : []),
      ]),
    ),
  ]
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 8);
  return {
    profile: p,
    institution: p.institutionId ? (insts.get(p.institutionId) ?? null) : null,
    clubs,
    recent: recent.posts,
    postCount: stats.reduce((s, x) => s + x.n, 0),
    hasListings: stats.some((s) => (s.type === "job" || s.type === "tuition") && s.n > 0),
    offerTags,
    isMe: !!viewer && viewer.id === p.id,
  };
}

/** Right-hand "Spotlight" column. */
export async function getSpotlight() {
  const db = await getDb();
  const since = new Date(Date.now() - 90 * 86400_000);
  const today = new Date().toISOString().slice(0, 10);
  const [topInst, upcoming, celebrations] = await Promise.all([
    db
      .select({ id: guildPosts.institutionId, n: sql<number>`count(*)::int` })
      .from(guildPosts)
      .where(
        and(
          eq(guildPosts.status, "published"),
          gte(guildPosts.createdAt, since),
          sql`${guildPosts.institutionId} is not null`,
        ),
      )
      .groupBy(guildPosts.institutionId)
      .orderBy(desc(sql`count(*)`))
      .limit(4),
    db
      .select({ id: guildPosts.id, title: guildPosts.title, date: sql<string>`${guildPosts.metadata}->>'eventDate'` })
      .from(guildPosts)
      .where(
        and(
          eq(guildPosts.status, "published"),
          eq(guildPosts.postType, "institute_ad"),
          sql`${guildPosts.metadata}->>'eventDate' >= ${today}`,
        ),
      )
      .orderBy(sql`${guildPosts.metadata}->>'eventDate'`)
      .limit(3),
    db
      .select({ id: guildPosts.id, title: guildPosts.title, author: guildPosts.authorDisplayName })
      .from(guildPosts)
      .where(and(eq(guildPosts.status, "published"), eq(guildPosts.postType, "celebration")))
      .orderBy(desc(guildPosts.createdAt))
      .limit(3),
  ]);
  const minis = await institutionMinis(topInst.map((x) => x.id!).filter(Boolean));
  return {
    institutes: topInst.map((x) => ({ ...minis.get(x.id!)!, posts: x.n })).filter((x) => x.id),
    upcoming,
    celebrations,
  };
}

/** For the ratings page: "On Shiksha Guild" box. */
export async function getInstitutionGuildPosts(institutionId: string, limit = 3) {
  const db = await getDb();
  const where = and(eq(guildPosts.institutionId, institutionId), visible(null));
  const [rows, [{ n }]] = await Promise.all([
    db.select().from(guildPosts).where(where).orderBy(desc(guildPosts.createdAt)).limit(limit),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(guildPosts)
      .where(where),
  ]);
  return { posts: rows, total: n };
}

export async function guildInstitutionOptions() {
  const db = await getDb();
  return db
    .select({ id: institutions.id, name: institutions.name, city: institutions.city, locality: institutions.locality })
    .from(institutions)
    .orderBy(institutions.city, institutions.name);
}
