import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { getDb } from "@/db/client";
import { guildProfiles, type GuildProfile } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { randomToken, sha256 } from "@/lib/crypto";
import type { GuildPersona } from "./constants";

/**
 * Guild identity (REQ-001: open access, no sign-in needed).
 * - Signed-in Shala users act as their own profile (guild_profiles.user_id).
 * - Everyone else gets an anonymous guest profile keyed by an httpOnly cookie.
 *   Only sha256(token) is stored, exactly like sessions.
 * The cookie is created on the first write (post, comment, react, join), never
 * on a page view, so browsing sets no identifier.
 */
export const GUILD_COOKIE = "shala_guild";
const GUEST_DAYS = 365;

/** Current Guild profile or null. Read-only: safe in server components. */
export const getGuildViewer = cache(async (): Promise<GuildProfile | null> => {
  const db = await getDb();
  const user = await getCurrentUser();
  if (user) {
    const p = await db.query.guildProfiles.findFirst({ where: eq(guildProfiles.userId, user.id) });
    if (p) return p;
  }
  const token = (await cookies()).get(GUILD_COOKIE)?.value;
  if (!token) return null;
  const p = await db.query.guildProfiles.findFirst({ where: eq(guildProfiles.guestKeyHash, sha256(token)) });
  return p ?? null;
});

/** For Server Actions only (sets a cookie). Returns the viewer's profile, creating it if needed. */
export async function ensureGuildProfile(defaults: {
  displayName?: string;
  personaTag?: GuildPersona;
}): Promise<GuildProfile> {
  const existing = await getGuildViewer();
  if (existing) return existing;
  const db = await getDb();
  const user = await getCurrentUser();
  const displayName = (defaults.displayName ?? "").trim().slice(0, 60) || (user ? "Shala member" : "Guest");
  if (user) {
    const [p] = await db
      .insert(guildProfiles)
      .values({ userId: user.id, displayName, personaTag: defaults.personaTag ?? null, city: user.city })
      .onConflictDoUpdate({ target: guildProfiles.userId, set: { updatedAt: new Date() } })
      .returning();
    return p;
  }
  const token = randomToken();
  const [p] = await db
    .insert(guildProfiles)
    .values({ guestKeyHash: sha256(token), displayName, personaTag: defaults.personaTag ?? null })
    .returning();
  (await cookies()).set(GUILD_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: GUEST_DAYS * 86400,
  });
  return p;
}
