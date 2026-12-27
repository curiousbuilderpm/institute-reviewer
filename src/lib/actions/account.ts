"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { consents, dataRequests, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { destroySession, getCurrentUser } from "@/lib/auth/session";
import { CITIES } from "@/lib/constants";
import { emailSchema } from "@/lib/validation";
import { POLICY_VERSION } from "@/lib/constants";

export type FormState = { ok?: boolean; error?: string; message?: string };

export async function updateProfile(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in again" };
  const rawEmail = String(form.get("email") ?? "").trim();
  const city = String(form.get("city") ?? "");
  let email: string | null = null;
  if (rawEmail) {
    const parsed = emailSchema.safeParse(rawEmail);
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    email = parsed.data;
  }
  const db = await getDb();
  await db
    .update(users)
    .set({ email, city: CITIES.some((c) => c.slug === city) ? city : null })
    .where(eq(users.id, user.id));
  await db.insert(consents).values({
    userId: user.id,
    purpose: "email_notifications",
    granted: !!email,
    policyVersion: POLICY_VERSION,
  });
  revalidatePath("/me");
  return { ok: true, message: email ? "Saved. We'll only email you about your reviews." : "Saved." };
}

/**
 * DPDP right to erasure. Hard-deletes the user row; reviews, ratings, saved
 * lists, sessions and consents cascade. A PII-free request record is kept as
 * evidence that the request was honoured.
 */
export async function deleteAccount(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in again" };
  if (form.get("confirm") !== "DELETE") return { error: 'Type DELETE to confirm' };
  const db = await getDb();
  const [req] = await db.insert(dataRequests).values({ userId: user.id, kind: "deletion" }).returning();
  await destroySession();
  await db.delete(users).where(eq(users.id, user.id));
  await db.update(dataRequests).set({ status: "completed", completedAt: new Date() }).where(eq(dataRequests.id, req.id));
  await audit(null, "user.erased", "data_request", req.id);
  redirect("/?deleted=1");
}
