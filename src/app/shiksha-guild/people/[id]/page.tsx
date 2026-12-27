import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/guild/Avatar";
import { InstitutionEntityCard } from "@/components/guild/InstitutionEntityCard";
import { PostList } from "@/components/guild/PostList";
import { cityName } from "@/lib/constants";
import { GUILD_PATH, personaLabel } from "@/lib/guild/constants";
import { getGuildViewer } from "@/lib/guild/identity";
import { getProfile } from "@/lib/guild/queries";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Profiles are never indexed: members may be students. */
export async function generateMetadata({ params }: PageProps<"/shiksha-guild/people/[id]">): Promise<Metadata> {
  const { id } = await params;
  const data = UUID.test(id) ? await getProfile(id, null) : null;
  return { title: data ? data.profile.displayName : "Profile not found", robots: { index: false, follow: false } };
}

export default async function PersonPage({ params }: PageProps<"/shiksha-guild/people/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const viewer = await getGuildViewer();
  const data = await getProfile(id, viewer);
  if (!data) notFound();
  const { profile: p, institution, clubs, recent, postCount, offerTags, isMe } = data;
  const persona = personaLabel(p.personaTag);
  return (
    <>
      <section className="card overflow-hidden">
        <div className="from-brand-700 via-brand-600 h-24 bg-gradient-to-r to-indigo-600" />
        <div className="-mt-10 px-4 pb-4">
          <div className="flex items-end justify-between gap-3">
            <span className="rounded-full border-4 border-white">
              <Avatar name={p.displayName} seed={p.id} persona={p.personaTag} size="lg" />
            </span>
            {isMe && (
              <Link href={`${GUILD_PATH}/profile`} className="btn-secondary px-4 py-1.5 text-sm">
                Edit profile
              </Link>
            )}
          </div>
          <h1 className="mt-2 text-xl font-bold">{p.displayName}</h1>
          {p.headline && <p className="text-sm">{p.headline}</p>}
          <p className="text-muted mt-1 text-xs">
            {[
              persona && `${persona} (self-declared)`,
              p.city && cityName(p.city),
              `${postCount} post${postCount === 1 ? "" : "s"}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {offerTags.length > 0 && (
            <div className="mt-3">
              <h2 className="text-muted text-xs font-semibold">Hiring / teaching</h2>
              <p className="mt-1 flex flex-wrap gap-1.5">
                {offerTags.map((t) => (
                  <Link
                    key={t}
                    href={`${GUILD_PATH}/jobs?subject=${encodeURIComponent(t)}`}
                    className="badge bg-sky-50 text-sky-800 hover:bg-sky-100"
                  >
                    {t}
                  </Link>
                ))}
              </p>
            </div>
          )}
        </div>
      </section>

      {institution && (
        <section className="card space-y-2 p-4" aria-labelledby="inst-h">
          <h2 id="inst-h" className="text-sm font-semibold">
            School / institute
          </h2>
          <InstitutionEntityCard inst={institution} />
        </section>
      )}

      {clubs.length > 0 && (
        <section className="card p-4" aria-labelledby="clubs-h">
          <h2 id="clubs-h" className="text-sm font-semibold">
            Clubs
          </h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {clubs.map((c) => (
              <li key={c.slug}>
                <Link href={`${GUILD_PATH}/clubs/${c.slug}`} className="chip-off">
                  <span aria-hidden>{c.icon}</span>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card p-4" aria-labelledby="bridge-h">
        <h2 id="bridge-h" className="text-sm font-semibold">
          Future LinkedIn Bridge
        </h2>
        {p.bridgeNotes ? (
          <p className="mt-2 text-sm whitespace-pre-line">{p.bridgeNotes}</p>
        ) : (
          <p className="text-muted mt-2 text-sm">
            {isMe ? (
              <>
                Add your projects, awards and goals.{" "}
                <Link href={`${GUILD_PATH}/profile`} className="text-brand-700 font-medium hover:underline">
                  Fill it in
                </Link>
              </>
            ) : (
              "Nothing added yet."
            )}
          </p>
        )}
      </section>

      <h2 className="px-1 pt-2 text-sm font-semibold">Recent posts</h2>
      <PostList posts={recent} empty={isMe ? "You haven't posted yet" : "No posts yet"} />
    </>
  );
}
