import type { Metadata } from "next";
import Link from "next/link";
import { JoinClubButton } from "@/components/guild/JoinClubButton";
import { GuildPageHeader } from "@/components/guild/PostList";
import { GUILD_PATH, labelOf, GUILD_CLUB_CATEGORIES } from "@/lib/guild/constants";
import { getGuildViewer } from "@/lib/guild/identity";
import { getClubs } from "@/lib/guild/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Clubs & networking", alternates: { canonical: `${GUILD_PATH}/clubs` } };

export default async function ClubsPage() {
  const viewer = await getGuildViewer();
  const clubs = await getClubs(viewer);
  return (
    <>
      <GuildPageHeader
        icon="🧩"
        title="Clubs & Networking"
        subtitle="Find your people across schools: gamers, readers, makers and mentors."
      />
      <ul className="grid gap-3 @lg:grid-cols-2">
        {clubs.map((c) => (
          <li key={c.slug} className="card flex flex-col p-4">
            <div className="flex items-start gap-3">
              <span aria-hidden className="bg-brand-50 grid size-12 shrink-0 place-items-center rounded-xl text-2xl">
                {c.icon}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold">
                  <Link href={`${GUILD_PATH}/clubs/${c.slug}`} className="hover:text-brand-700 hover:underline">
                    {c.name}
                  </Link>
                </h2>
                <p className="text-muted text-xs">
                  {labelOf(GUILD_CLUB_CATEGORIES, c.category)} · {c.memberCount} member{c.memberCount === 1 ? "" : "s"}{" "}
                  · {c.postCount} post
                  {c.postCount === 1 ? "" : "s"}
                </p>
              </div>
            </div>
            <p className="text-ink/85 mt-3 flex-1 text-sm">{c.description}</p>
            <div className="mt-4 flex items-center justify-between">
              <Link
                href={`${GUILD_PATH}/clubs/${c.slug}`}
                className="text-brand-700 text-sm font-semibold hover:underline"
              >
                Open club →
              </Link>
              <JoinClubButton slug={c.slug} joined={c.joined} name={c.name} />
            </div>
          </li>
        ))}
      </ul>
      <section className="card overflow-hidden" aria-labelledby="bridge">
        <div className="to-brand-700 bg-gradient-to-r from-indigo-700 px-4 py-3 text-white">
          <p className="text-xs font-semibold tracking-wide uppercase opacity-80">Coming next</p>
          <h2 id="bridge" className="text-base font-bold">
            Future LinkedIn Bridge
          </h2>
        </div>
        <div className="space-y-2 p-4 text-sm">
          <p>
            Students and teachers can already describe their projects, awards and goals in the{" "}
            <strong>Future LinkedIn Bridge</strong> section of their Guild profile. When you’re ready for college and
            careers, it becomes the start of your professional profile.
          </p>
          <Link href={`${GUILD_PATH}/profile`} className="btn-secondary mt-1 px-4 py-1.5 text-sm">
            Fill in my Bridge section
          </Link>
        </div>
      </section>
    </>
  );
}
