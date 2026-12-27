import type { MetadataRoute } from "next";
import { getDb } from "@/db/client";
import { institutions } from "@/db/schema";
import { CITIES, SITE } from "@/lib/constants";
import { GUILD_CLUBS } from "@/lib/guild/constants";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = await getDb();
  const rows = await db.select({ slug: institutions.slug, updatedAt: institutions.updatedAt }).from(institutions);
  return [
    { url: SITE.url, changeFrequency: "daily", priority: 1 },
    { url: `${SITE.url}/schools`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE.url}/shiksha-guild`, changeFrequency: "hourly", priority: 0.8 },
    ...["jobs", "market", "clubs", "celebrations"].map((s) => ({ url: `${SITE.url}/shiksha-guild/${s}`, changeFrequency: "daily" as const, priority: 0.6 })),
    ...GUILD_CLUBS.map((c) => ({ url: `${SITE.url}/shiksha-guild/clubs/${c.slug}`, changeFrequency: "daily" as const, priority: 0.5 })),
    ...CITIES.map((c) => ({ url: `${SITE.url}/city/${c.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...rows.map((r) => ({ url: `${SITE.url}/schools/${r.slug}`, lastModified: r.updatedAt, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
