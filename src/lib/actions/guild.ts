"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import {
  guildBookmarks,
  guildClubMembers,
  guildClubs,
  guildComments,
  guildPosts,
  guildProfiles,
  guildReactions,
  guildReports,
  institutions,
} from "@/db/schema";
import { audit } from "@/lib/audit";
import { redactPii, screen } from "@/lib/moderation";
import { clientIpHash, rateLimit } from "@/lib/rate-limit";
import { GUILD_PATH } from "@/lib/guild/constants";
import { ensureGuildProfile, getGuildViewer } from "@/lib/guild/identity";
import {
  guildCommentSchema,
  guildPostSchema,
  guildProfileSchema,
  guildReactionSchema,
  guildReportSchema,
} from "@/lib/guild/validation";

/**
 * Shiksha Guild write API (REQ-001, #6). Contract, same shape as the review actions:
 *  - open access: no sign-in required; a guest profile is created on first write
 *  - zod-validated input                → { ok:false, error, field }
 *  - rate limited per identity and IP   → { ok:false, error }
 *  - all free text is screened: phone numbers / emails removed, profanity masked;
 *    risk terms hold the post as `flagged` (visible only to its author) for a moderator
 */
export type GuildResult = { ok: true; id?: string; message?: string } | { ok: false; error: string; field?: string };

function firstIssue(e: { issues: { message: string; path: PropertyKey[] }[] }): GuildResult {
  const i = e.issues[0];
  return { ok: false, error: i.message, field: i.path.map(String).join(".") };
}

async function limited(kind: string, profileId: string, perId: number, perIp: number) {
  const ip = await clientIpHash();
  return (
    (await rateLimit(`guild:${kind}:p:${profileId}`, perId, 86400)) &&
    (await rateLimit(`guild:${kind}:ip:${ip}`, perIp, 86400))
  );
}

/** Display names must not carry contact details either. */
/**
 * What holds Guild content for a moderator: profanity or allegation terms.
 * Naming a person is normal here (teacher spotlights, club captains), unlike in
 * reviews, so the "names-individual" signal alone does not hold a post.
 */
function holds(flags: { profanity: string[]; risk: string[] }) {
  return flags.profanity.length > 0 || flags.risk.some((r) => r !== "names-individual");
}

function cleanName(name: string) {
  return (
    redactPii(name)
      .text.replace(/\[[^\]]+ removed\]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60) || "Guest"
  );
}

export async function createGuildPost(input: unknown): Promise<GuildResult> {
  const parsed = guildPostSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  const v = parsed.data;
  const profile = await ensureGuildProfile({ displayName: cleanName(v.displayName), personaTag: v.roleTag });
  if (!(await limited("post", profile.id, 10, 30)))
    return { ok: false, error: "You've posted a lot today. Please try again tomorrow." };

  const db = await getDb();
  if (v.institutionId) {
    const inst = await db.query.institutions.findFirst({
      where: eq(institutions.id, v.institutionId),
      columns: { id: true },
    });
    if (!inst) return { ok: false, error: "That institution isn't listed", field: "institutionId" };
  }
  // Contact details are allowed only in the explicit, labelled contact field of listings.
  const contact = typeof v.metadata.contact === "string" ? v.metadata.contact : undefined;
  const { fields, flags } = screen({ title: v.title, body: v.body } as Record<string, string | undefined>);
  const metaText = screen(
    Object.fromEntries(
      Object.entries(v.metadata).filter(([k, x]) => k !== "contact" && typeof x === "string"),
    ) as Record<string, string>,
  );
  const held = holds(flags) || holds(metaText.flags);
  const name = cleanName(v.displayName);

  const [row] = await db
    .insert(guildPosts)
    .values({
      authorId: profile.id,
      authorDisplayName: name,
      roleTag: v.roleTag ?? null,
      postType: v.postType,
      title: fields.title!,
      body: fields.body!,
      institutionId: v.institutionId ?? null,
      clubSlug: v.clubSlug ?? null,
      city: v.city ?? null,
      tags: v.tags,
      linkUrl: v.linkUrl ?? null,
      metadata: { ...v.metadata, ...metaText.fields, ...(contact ? { contact } : {}) },
      status: held ? "flagged" : "published",
      autoFlags: flags,
    })
    .returning({ id: guildPosts.id });
  // Keep the profile name in step with how they last chose to appear.
  if (profile.displayName !== name || (v.roleTag && profile.personaTag !== v.roleTag)) {
    await db
      .update(guildProfiles)
      .set({ displayName: name, personaTag: v.roleTag ?? profile.personaTag, updatedAt: new Date() })
      .where(eq(guildProfiles.id, profile.id));
  }
  await audit(profile.userId, held ? "guild.post_held" : "guild.post_created", "guild_post", row.id, { flags });
  revalidatePath(GUILD_PATH, "layout");
  return {
    ok: true,
    id: row.id,
    message: held
      ? "Posted for review. A moderator will check it before others can see it."
      : flags.pii.length
        ? "Posted. We removed phone numbers or emails from the text; use the contact field on listings instead."
        : "Posted.",
  };
}

export async function addGuildComment(input: unknown): Promise<GuildResult> {
  const parsed = guildCommentSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  const v = parsed.data;
  const db = await getDb();
  const post = await db.query.guildPosts.findFirst({
    where: eq(guildPosts.id, v.postId),
    columns: { id: true, status: true },
  });
  if (!post || post.status === "hidden") return { ok: false, error: "That post is no longer available" };
  let parentId = v.parentId ?? null;
  if (parentId) {
    const parent = await db.query.guildComments.findFirst({ where: eq(guildComments.id, parentId) });
    if (!parent || parent.postId !== v.postId) return { ok: false, error: "That comment is no longer available" };
    parentId = parent.parentId ?? parent.id; // one level of replies
  }
  const profile = await ensureGuildProfile({ displayName: cleanName(v.displayName) });
  if (!(await limited("comment", profile.id, 60, 200)))
    return { ok: false, error: "Too many comments today. Please try again tomorrow." };
  const { fields, flags } = screen({ body: v.body });
  const held = holds(flags);
  const [row] = await db
    .insert(guildComments)
    .values({
      postId: v.postId,
      parentId,
      authorId: profile.id,
      authorDisplayName: cleanName(v.displayName),
      body: fields.body!,
      status: held ? "flagged" : "published",
    })
    .returning({ id: guildComments.id });
  revalidatePath(`${GUILD_PATH}/posts/${v.postId}`);
  return { ok: true, id: row.id, message: held ? "Your comment will appear after a quick review." : undefined };
}

/** Idempotent: the same reaction again removes it; a different one replaces it. */
export async function toggleGuildReaction(input: unknown): Promise<GuildResult & { reaction?: string | null }> {
  const parsed = guildReactionSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  const { postId, type } = parsed.data;
  const profile = await ensureGuildProfile({});
  if (!(await limited("react", profile.id, 400, 1500))) return { ok: false, error: "Slow down a little." };
  const db = await getDb();
  const existing = await db.query.guildReactions.findFirst({
    where: and(eq(guildReactions.postId, postId), eq(guildReactions.profileId, profile.id)),
  });
  if (existing?.type === type) {
    await db
      .delete(guildReactions)
      .where(and(eq(guildReactions.postId, postId), eq(guildReactions.profileId, profile.id)));
    return { ok: true, reaction: null };
  }
  await db
    .insert(guildReactions)
    .values({ postId, profileId: profile.id, type })
    .onConflictDoUpdate({
      target: [guildReactions.postId, guildReactions.profileId],
      set: { type, createdAt: new Date() },
    });
  return { ok: true, reaction: type };
}

export async function toggleGuildBookmark(postId: string): Promise<GuildResult & { saved?: boolean }> {
  if (!/^[0-9a-f-]{36}$/.test(postId)) return { ok: false, error: "Invalid post" };
  const profile = await ensureGuildProfile({});
  const db = await getDb();
  const where = and(eq(guildBookmarks.postId, postId), eq(guildBookmarks.profileId, profile.id));
  const existing = await db.query.guildBookmarks.findFirst({ where });
  if (existing) await db.delete(guildBookmarks).where(where);
  else await db.insert(guildBookmarks).values({ postId, profileId: profile.id }).onConflictDoNothing();
  revalidatePath(`${GUILD_PATH}/saved`);
  return { ok: true, saved: !existing };
}

export async function toggleGuildClub(slug: string): Promise<GuildResult & { joined?: boolean }> {
  const db = await getDb();
  const club = await db.query.guildClubs.findFirst({ where: eq(guildClubs.slug, slug) });
  if (!club) return { ok: false, error: "Club not found" };
  const profile = await ensureGuildProfile({});
  const where = and(eq(guildClubMembers.clubSlug, slug), eq(guildClubMembers.profileId, profile.id));
  const existing = await db.query.guildClubMembers.findFirst({ where });
  if (existing) await db.delete(guildClubMembers).where(where);
  else await db.insert(guildClubMembers).values({ clubSlug: slug, profileId: profile.id }).onConflictDoNothing();
  revalidatePath(GUILD_PATH, "layout");
  return { ok: true, joined: !existing };
}

export async function updateGuildProfile(input: unknown): Promise<GuildResult> {
  const parsed = guildProfileSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  const v = parsed.data;
  const profile = await ensureGuildProfile({ displayName: cleanName(v.displayName) });
  const { fields, flags } = screen({ headline: v.headline, bridgeNotes: v.bridgeNotes } as Record<
    string,
    string | undefined
  >);
  if (holds(flags)) {
    return { ok: false, error: "Please remove offensive words or allegations from your profile." };
  }
  const db = await getDb();
  await db
    .update(guildProfiles)
    .set({
      displayName: cleanName(v.displayName),
      personaTag: v.personaTag ?? null,
      headline: fields.headline ?? null,
      city: v.city ?? null,
      institutionId: v.institutionId ?? null,
      bridgeNotes: fields.bridgeNotes ?? null,
      updatedAt: new Date(),
    })
    .where(eq(guildProfiles.id, profile.id));
  revalidatePath(GUILD_PATH, "layout");
  return {
    ok: true,
    id: profile.id,
    message: flags.pii.length ? "Saved. We removed contact details: profiles are public." : "Saved.",
  };
}

/** Reports never delete; at the threshold the item is hidden until a moderator decides. */
export async function reportGuildContent(input: unknown): Promise<GuildResult> {
  const parsed = guildReportSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  const v = parsed.data;
  const ip = await clientIpHash();
  if (!(await rateLimit(`guild:report:ip:${ip}`, 20, 86400)))
    return { ok: false, error: "Too many reports from this network today." };
  const viewer = await getGuildViewer();
  const db = await getDb();
  await db.insert(guildReports).values({
    postId: v.postId ?? null,
    commentId: v.commentId ?? null,
    reporterProfileId: viewer?.id ?? null,
    reason: v.reason,
    details: v.details ? screen({ d: v.details }).fields.d : null,
  });
  if (v.postId) {
    await db
      .update(guildPosts)
      .set({ reportCount: sql`${guildPosts.reportCount} + 1` })
      .where(eq(guildPosts.id, v.postId));
  } else if (v.commentId) {
    await db
      .update(guildComments)
      .set({ reportCount: sql`${guildComments.reportCount} + 1` })
      .where(eq(guildComments.id, v.commentId));
  }
  await audit(null, "guild.report", v.postId ? "guild_post" : "guild_comment", v.postId ?? v.commentId, {
    reason: v.reason,
  });
  return { ok: true, message: "Thanks. Our moderators will take a look." };
}
