import Link from "next/link";
import type { GuildPost } from "@/db/schema";
import { GUILD_PATH, postType } from "@/lib/guild/constants";
import { timeAgo } from "@/lib/guild/format";

/** Ratings page → Guild cross-link: this institute's latest community posts. */
export function OnGuildBox({
  slug,
  name,
  posts,
  total,
}: {
  slug: string;
  name: string;
  posts: GuildPost[];
  total: number;
}) {
  const now = new Date();
  return (
    <section className="card p-5 text-sm" aria-labelledby="guild-h">
      <h2 id="guild-h" className="font-semibold">
        On Shiksha Guild
      </h2>
      {posts.length === 0 ? (
        <p className="text-muted mt-1">
          No community posts about {name} yet.{" "}
          <Link href={GUILD_PATH} className="text-brand-700 font-medium hover:underline">
            Visit the Guild
          </Link>
        </p>
      ) : (
        <>
          <p className="text-muted mt-0.5 text-xs">
            Jobs, events and updates from the school community. Not part of the ratings.
          </p>
          <ul className="mt-3 space-y-2.5">
            {posts.map((p) => {
              const t = postType(p.postType);
              return (
                <li key={p.id} className="flex items-start gap-2">
                  <span aria-hidden className="mt-0.5">
                    {t?.icon}
                  </span>
                  <span className="min-w-0">
                    <Link
                      href={`${GUILD_PATH}/posts/${p.id}`}
                      className="hover:text-brand-700 line-clamp-2 font-medium hover:underline"
                    >
                      {p.title}
                    </Link>
                    <span className="text-muted text-xs">
                      {p.postType === "institute_ad" ? "Promoted · Institute Ad" : t?.label} ·{" "}
                      {timeAgo(p.createdAt, now)}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
          <Link
            href={`${GUILD_PATH}?institution=${slug}`}
            className="text-brand-700 mt-3 inline-block text-xs font-semibold hover:underline"
          >
            See all {total} post{total === 1 ? "" : "s"} →
          </Link>
        </>
      )}
    </section>
  );
}
