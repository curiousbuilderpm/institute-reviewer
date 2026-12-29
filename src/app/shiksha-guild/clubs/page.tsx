import type { Metadata } from "next";
import Link from "next/link";
import { JoinClubButton } from "@/components/guild/JoinClubButton";
import { GuildPageHeader } from "@/components/guild/PostList";
import { GUILD_PATH, labelOf, GUILD_CLUB_CATEGORIES } from "@/lib/guild/constants";
import { getGuildViewer } from "@/lib/guild/identity";
import { getClubs } from "@/lib/guild/queries";
import { StatusBadge } from "@/components/ui";

/** One band per club category, so the four kinds of club are told apart at a glance. */
const CLUB_BAND: Record<string, string> = {
  hobby: "from-amber-200 to-rose-200",
  gaming: "from-violet-300 to-indigo-200",
  book: "from-sky-200 to-teal-100",
  networking: "from-brand-200 to-emerald-100",
};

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
          <li key={c.slug} className="card card-hover flex flex-col overflow-hidden">
            {/* Club card (Duolingo): a colour band per category, a big badge, the numbers that show it's alive. */}
            <div className={`relative h-16 bg-gradient-to-r ${CLUB_BAND[c.category] ?? CLUB_BAND.hobby}`}>
              <span className="absolute top-2.5 right-3">
                <StatusBadge tone="neutral" dot={false}>{labelOf(GUILD_CLUB_CATEGORIES, c.category)}</StatusBadge>
              </span>
            </div>
            <div className="-mt-8 flex flex-1 flex-col px-4 pb-4">
              <span
                aria-hidden
                className="relative grid size-16 place-items-center rounded-2xl border-4 border-white bg-white text-3xl shadow-[var(--shadow-float)]"
              >
                {c.icon}
              </span>
              <h2 className="mt-2 text-lg font-semibold">
                <Link href={`${GUILD_PATH}/clubs/${c.slug}`} className="hover:text-brand-700 hover:underline">
                  {c.name}
                </Link>
              </h2>
              <dl className="mt-2 flex gap-2 text-xs">
                <div className="rounded-lg bg-canvas px-2.5 py-1.5">
                  <dt className="sr-only">Members</dt>
                  <dd>
                    <strong className="text-sm tabular-nums">{c.memberCount}</strong>{" "}
                    <span className="text-muted">member{c.memberCount === 1 ? "" : "s"}</span>
                  </dd>
                </div>
                <div className="rounded-lg bg-canvas px-2.5 py-1.5">
                  <dt className="sr-only">Posts</dt>
                  <dd>
                    <strong className="text-sm tabular-nums">{c.postCount}</strong>{" "}
                    <span className="text-muted">post{c.postCount === 1 ? "" : "s"}</span>
                  </dd>
                </div>
              </dl>
              <p className="mt-3 flex-1 text-sm text-ink/85">{c.description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                <Link href={`${GUILD_PATH}/clubs/${c.slug}`} className="text-sm font-semibold text-brand-700 hover:underline">
                  Open club →
                </Link>
                <JoinClubButton slug={c.slug} joined={c.joined} name={c.name} />
              </div>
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
