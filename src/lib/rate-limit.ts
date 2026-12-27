import "server-only";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db/client";
import { rateLimitEvents } from "@/db/schema";
import { sha256 } from "./crypto";

/** Sliding-window limiter backed by Postgres. Returns false when the caller is over the limit. */
export async function rateLimit(bucket: string, limit: number, windowSeconds: number): Promise<boolean> {
  const db = await getDb();
  const since = new Date(Date.now() - windowSeconds * 1000);
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(rateLimitEvents)
    .where(and(eq(rateLimitEvents.bucket, bucket), gt(rateLimitEvents.createdAt, since)));
  if (n >= limit) return false;
  await db.insert(rateLimitEvents).values({ bucket });
  // Opportunistic cleanup (cheap; replace with a scheduled job at scale).
  if (Math.random() < 0.02) {
    await db.delete(rateLimitEvents).where(lt(rateLimitEvents.createdAt, new Date(Date.now() - 86400_000)));
  }
  return true;
}

/** Client IP, hashed — we rate-limit by IP without storing raw IPs. */
export async function clientIpHash(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  return sha256(ip).slice(0, 16);
}
