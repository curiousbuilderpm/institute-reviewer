"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db/client";
import { institutionReplies, reports, reviews } from "@/db/schema";
import { audit } from "@/lib/audit";
import { requireStaff } from "@/lib/auth/session";

const decision = z.object({
  id: z.string().uuid(),
  decision: z.enum(["approved", "rejected", "flagged"]),
  note: z.string().trim().max(500).optional(),
});

/** Moderate a review. Idempotent: re-applying the same decision is a no-op update. */
export async function moderateReview(form: FormData) {
  const staff = await requireStaff();
  const v = decision.parse({ id: form.get("id"), decision: form.get("decision"), note: form.get("note") || undefined });
  const db = await getDb();
  await db
    .update(reviews)
    .set({ status: v.decision, moderationNote: v.note ?? null, moderatedBy: staff.id, moderatedAt: new Date() })
    .where(eq(reviews.id, v.id));
  await audit(staff.id, `review.${v.decision}`, "review", v.id, { note: v.note });
  revalidatePath("/admin");
}

const resolve = z.object({
  id: z.string().uuid(),
  outcome: z.enum(["upheld", "dismissed"]),
  note: z.string().trim().max(500).optional(),
});

/** Upholding a report sends the review back to `flagged` (hidden) for re-review — it is not deleted. */
export async function resolveReport(form: FormData) {
  const staff = await requireStaff();
  const v = resolve.parse({ id: form.get("id"), outcome: form.get("outcome"), note: form.get("note") || undefined });
  const db = await getDb();
  const [r] = await db
    .update(reports)
    .set({ status: v.outcome, resolutionNote: v.note ?? null, resolvedBy: staff.id, resolvedAt: new Date() })
    .where(eq(reports.id, v.id))
    .returning();
  if (r && v.outcome === "upheld") {
    await db
      .update(reviews)
      .set({ status: "flagged", moderationNote: `Report upheld: ${v.note ?? r.reason}`, moderatedBy: staff.id, moderatedAt: new Date() })
      .where(eq(reviews.id, r.reviewId));
  }
  await audit(staff.id, `report.${v.outcome}`, "report", v.id);
  revalidatePath("/admin");
}

export async function moderateReply(form: FormData) {
  const staff = await requireStaff();
  const v = z
    .object({ id: z.string().uuid(), decision: z.enum(["approved", "rejected"]) })
    .parse({ id: form.get("id"), decision: form.get("decision") });
  const db = await getDb();
  await db.update(institutionReplies).set({ status: v.decision, moderatedAt: new Date() }).where(eq(institutionReplies.id, v.id));
  await audit(staff.id, `reply.${v.decision}`, "institution_reply", v.id);
  revalidatePath("/admin");
}
