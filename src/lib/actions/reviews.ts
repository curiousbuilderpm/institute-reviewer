"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { consents, institutionReplies, institutions, reports, reviewRatings, reviews, savedInstitutions } from "@/db/schema";
import { audit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth/session";
import { screen } from "@/lib/moderation";
import { clientIpHash, rateLimit } from "@/lib/rate-limit";
import { reportSchema, reviewInputSchema } from "@/lib/validation";
import { POLICY_VERSION } from "@/lib/constants";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string; field?: string };

/**
 * Submit (or update) a review. Contract:
 *  - requires a phone-verified session            → { ok:false, error:"AUTH_REQUIRED" }
 *  - zod-validated input                          → { ok:false, error, field }
 *  - 5 submissions / user / 24h                   → { ok:false, error:"RATE_LIMITED" }
 *  - idempotent per (user, institution): resubmitting replaces the previous
 *    review and sends it back to moderation.
 *  - never publishes directly: status is `pending`, or `flagged` if auto-checks fire.
 */
export async function submitReview(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user?.phoneVerifiedAt) return { ok: false, error: "AUTH_REQUIRED" };

  const parsed = reviewInputSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.message, field: String(issue.path[0] ?? "") };
  }
  if (!(await rateLimit(`review:user:${user.id}`, 5, 86400))) {
    return { ok: false, error: "You've submitted several reviews today. Please try again tomorrow." };
  }
  const v = parsed.data;
  const db = await getDb();
  const inst = await db.query.institutions.findFirst({ where: eq(institutions.id, v.institutionId) });
  if (!inst) return { ok: false, error: "That institution no longer exists", field: "institutionId" };

  // Topic comments (FB-005) go through the same PII / profanity / risk screen.
  const commentFields = Object.fromEntries(Object.entries(v.ratingComments).map(([k, c]) => [`comment:${k}`, c]));
  const { fields, flags, needsPriorityReview } = screen({
    title: v.title,
    summary: v.summary,
    pros: v.pros,
    cons: v.cons,
    advice: v.advice,
    ...commentFields,
  } as Record<string, string | undefined>);

  const values = {
    institutionId: inst.id,
    userId: user.id,
    status: needsPriorityReview ? ("flagged" as const) : ("pending" as const),
    overallRating: v.overallRating,
    wouldRecommend: v.wouldRecommend,
    stage: v.stage,
    cohortYear: v.cohortYear ?? null,
    board: v.board ?? inst.boards[0] ?? null,
    title: fields.title!,
    summary: fields.summary!,
    pros: fields.pros ?? null,
    cons: fields.cons ?? null,
    advice: fields.advice ?? null,
    reviewerCity: v.reviewerCity ?? user.city ?? inst.city,
    autoFlags: flags,
    moderatedBy: null,
    moderatedAt: null,
    moderationNote: null,
    updatedAt: new Date(),
  };

  const reviewId = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(reviews)
      .values(values)
      .onConflictDoUpdate({ target: [reviews.userId, reviews.institutionId], set: values })
      .returning({ id: reviews.id });
    await tx.delete(reviewRatings).where(eq(reviewRatings.reviewId, row.id));
    await tx.insert(reviewRatings).values([
      { reviewId: row.id, parameterKey: "overall", score: v.overallRating },
      ...Object.entries(v.ratings).map(([k, score]) => ({
        reviewId: row.id,
        parameterKey: k,
        score,
        comment: fields[`comment:${k}`]?.trim().slice(0, 280) || null,
      })),
    ]);
    await tx.insert(consents).values({
      userId: user.id,
      purpose: "review_publication",
      granted: true,
      policyVersion: POLICY_VERSION,
    });
    return row.id;
  });
  await audit(user.id, "review.submitted", "review", reviewId, { flags });
  revalidatePath("/me");
  return {
    ok: true,
    message: flags.pii.length
      ? "Submitted. We removed some personal details (like phone numbers) to protect your privacy."
      : "Submitted for moderation.",
  };
}

export async function deleteMyReview(reviewId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "AUTH_REQUIRED" };
  const db = await getDb();
  const res = await db
    .delete(reviews)
    .where(and(eq(reviews.id, reviewId), eq(reviews.userId, user.id)))
    .returning({ id: reviews.id, institutionId: reviews.institutionId });
  if (!res.length) return { ok: false, error: "Review not found" };
  await audit(user.id, "review.deleted_by_author", "review", reviewId);
  revalidatePath("/me");
  return { ok: true };
}

/**
 * Report / right-of-reply intake. Never hides a review automatically:
 * it creates an `open` report for a moderator, and (for institutions) an
 * optional public reply that is also moderated.
 */
export async function reportReview(input: unknown): Promise<ActionResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const user = await getCurrentUser();
  const ip = await clientIpHash();
  if (!(await rateLimit(`report:ip:${ip}`, 10, 86400))) {
    return { ok: false, error: "Too many reports from this network today." };
  }
  if (v.reporterKind === "institution" && !v.contactEmail) {
    return { ok: false, error: "An official email is required so we can verify the institution." };
  }
  const db = await getDb();
  const review = await db.query.reviews.findFirst({ where: eq(reviews.id, v.reviewId) });
  if (!review || review.status !== "approved") return { ok: false, error: "Review not found" };

  const { fields } = screen({ details: v.details, replyBody: v.replyBody });
  await db.insert(reports).values({
    reviewId: review.id,
    reporterUserId: user?.id ?? null,
    reporterKind: user && v.reporterKind === "anonymous" ? "parent" : v.reporterKind,
    reason: v.reason,
    details: fields.details!,
    contactEmail: v.contactEmail ?? null,
  });
  if (v.reporterKind === "institution" && fields.replyBody) {
    await db
      .insert(institutionReplies)
      .values({
        reviewId: review.id,
        institutionId: review.institutionId,
        body: fields.replyBody,
        responderName: v.responderName ?? "School administration",
        contactEmail: v.contactEmail!,
      })
      .onConflictDoUpdate({
        target: institutionReplies.reviewId,
        set: { body: fields.replyBody, status: "pending", createdAt: new Date() },
      });
  }
  await audit(user?.id ?? null, "report.created", "review", review.id, { reason: v.reason, kind: v.reporterKind });
  return { ok: true, message: "Thanks — our moderation team will look at this within 72 hours." };
}

export async function toggleSaved(institutionId: string): Promise<ActionResult & { saved?: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "AUTH_REQUIRED" };
  const db = await getDb();
  const existing = await db.query.savedInstitutions.findFirst({
    where: and(eq(savedInstitutions.userId, user.id), eq(savedInstitutions.institutionId, institutionId)),
  });
  if (existing) {
    await db
      .delete(savedInstitutions)
      .where(and(eq(savedInstitutions.userId, user.id), eq(savedInstitutions.institutionId, institutionId)));
  } else {
    await db.insert(savedInstitutions).values({ userId: user.id, institutionId }).onConflictDoNothing();
  }
  revalidatePath("/me");
  return { ok: true, saved: !existing };
}
