"use server";

import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { consents, otpChallenges, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { createSession, destroySession } from "@/lib/auth/session";
import { sendOtp } from "@/lib/auth/otp-provider";
import { blocksStaffSignIn, roleForSignIn, STAFF_BLOCKED_MESSAGE } from "@/lib/auth/otp-policy";
import { safeEqualHex, sha256, sixDigitCode } from "@/lib/crypto";
import { clientIpHash, rateLimit } from "@/lib/rate-limit";
import { requestOtpSchema, verifyOtpSchema } from "@/lib/validation";
import { POLICY_VERSION } from "@/lib/constants";


const OTP_TTL_MIN = 10;
const MAX_ATTEMPTS = 5;

export type OtpState =
  | { step: "phone"; error?: string; phone?: string }
  | { step: "code"; phone: string; channel: "sms" | "whatsapp"; devCode?: string; error?: string };

function safeNext(next: unknown): string {
  const n = typeof next === "string" ? next : "/me";
  // Only same-site relative paths: blocks open-redirects like //evil.com.
  return n.startsWith("/") && !n.startsWith("//") ? n : "/me";
}

export async function requestOtp(_prev: OtpState, form: FormData): Promise<OtpState> {
  const parsed = requestOtpSchema.safeParse({
    phone: form.get("phone"),
    channel: form.get("channel") ?? "whatsapp",
    consent: form.get("consent") ?? undefined,
  });
  if (!parsed.success) {
    return { step: "phone", error: parsed.error.issues[0].message, phone: String(form.get("phone") ?? "") };
  }
  const { phone, channel } = parsed.data;
  const ip = await clientIpHash();
  if (!(await rateLimit(`otp:phone:${phone}`, 3, 15 * 60)) || !(await rateLimit(`otp:ip:${ip}`, 10, 60 * 60))) {
    return { step: "phone", phone, error: "Too many codes requested. Please wait 15 minutes and try again." };
  }
  const db = await getDb();
  // SEC-001 (#7): on a live site that shows codes on screen, staff numbers get no code.
  const existing = await db.query.users.findFirst({ where: eq(users.phoneE164, phone), columns: { role: true } });
  if (blocksStaffSignIn(roleForSignIn(phone, existing?.role))) {
    return { step: "phone", phone, error: STAFF_BLOCKED_MESSAGE };
  }
  const code = sixDigitCode();
  await db.insert(otpChallenges).values({
    phoneE164: phone,
    codeHash: sha256(code),
    channel,
    expiresAt: new Date(Date.now() + OTP_TTL_MIN * 60_000),
  });
  const sent = await sendOtp(phone, code, channel);
  if (!sent.ok) return { step: "phone", phone, error: "We couldn't send the code right now. Please try again shortly." };
  return { step: "code", phone, channel, devCode: sent.devCode };
}

export async function verifyOtp(prev: OtpState, form: FormData): Promise<OtpState> {
  const parsed = verifyOtpSchema.safeParse({ phone: form.get("phone"), code: form.get("code") });
  const phone = prev.step === "code" ? prev.phone : String(form.get("phone") ?? "");
  const channel = prev.step === "code" ? prev.channel : "sms";
  const devCode = prev.step === "code" ? prev.devCode : undefined;
  if (!parsed.success) return { step: "code", phone, channel, devCode, error: parsed.error.issues[0].message };

  const db = await getDb();
  const [challenge] = await db
    .select()
    .from(otpChallenges)
    .where(
      and(
        eq(otpChallenges.phoneE164, parsed.data.phone),
        isNull(otpChallenges.consumedAt),
        gt(otpChallenges.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(otpChallenges.createdAt))
    .limit(1);

  if (!challenge) return { step: "phone", phone, error: "That code has expired. Request a new one." };
  if (challenge.attempts >= MAX_ATTEMPTS) {
    return { step: "phone", phone, error: "Too many wrong attempts. Request a new code." };
  }
  if (!safeEqualHex(challenge.codeHash, sha256(parsed.data.code))) {
    await db
      .update(otpChallenges)
      .set({ attempts: challenge.attempts + 1 })
      .where(eq(otpChallenges.id, challenge.id));
    return { step: "code", phone, channel, devCode, error: "Incorrect code. Please check and try again." };
  }
  await db.update(otpChallenges).set({ consumedAt: new Date() }).where(eq(otpChallenges.id, challenge.id));

  let user = await db.query.users.findFirst({ where: eq(users.phoneE164, parsed.data.phone) });
  const role = roleForSignIn(parsed.data.phone, user?.role);
  // Defence in depth for SEC-001 (#7): never create a staff session from an on-screen code.
  if (blocksStaffSignIn(role)) {
    await audit(user?.id ?? null, "auth.staff_blocked", "user", user?.id, { reason: "on_screen_code" });
    return { step: "phone", phone, error: STAFF_BLOCKED_MESSAGE };
  }
  if (!user) {
    [user] = await db
      .insert(users)
      .values({
        phoneE164: parsed.data.phone,
        phoneVerifiedAt: new Date(),
        role,
      })
      .returning();
    await db.insert(consents).values({
      userId: user.id,
      purpose: "phone_verification",
      granted: true,
      policyVersion: POLICY_VERSION,
    });
    await audit(user.id, "user.created", "user", user.id);
  }
  await db
    .update(users)
    .set({ lastLoginAt: new Date(), phoneVerifiedAt: user.phoneVerifiedAt ?? new Date() })
    .where(eq(users.id, user.id));
  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/");
}

/** Single entry point for the two-step form so the client keeps one state machine. */
export async function otpFlow(prev: OtpState, form: FormData): Promise<OtpState> {
  const intent = form.get("intent");
  if (intent === "verify") return verifyOtp(prev, form);
  if (intent === "change") return { step: "phone", phone: prev.step === "code" ? prev.phone : undefined };
  return requestOtp(prev, form);
}
