import type { Metadata } from "next";
import Link from "next/link";
import { GuildNav } from "@/components/guild/GuildNav";
import { ClubsMini, SpotlightRail, ViewerCard } from "@/components/guild/Sidebars";
import { getCurrentUser } from "@/lib/auth/session";
import { GUILD_PATH } from "@/lib/guild/constants";
import { getGuildViewer } from "@/lib/guild/identity";
import { getClubs, getSpotlight } from "@/lib/guild/queries";

export const metadata: Metadata = {
  title: {
    default: "Shiksha Guild: the network for students, teachers, parents and schools",
    template: "%s · Shiksha Guild",
  },
  description:
    "Teaching jobs, tuition, school announcements, clubs and celebrations from India's school community. Every institute links to its parent ratings.",
};

/**
 * Shiksha Guild shell (REQ-001, #6): LinkedIn-style 3 columns.
 *   left  = who you are + section nav + clubs
 *   centre = the page (feed, boards, clubs, profile…)
 *   right = discovery / spotlight
 * On phones the nav becomes a tab strip and the rails drop below the content.
 */
export default async function GuildLayout({ children }: LayoutProps<"/shiksha-guild">) {
  const viewer = await getGuildViewer();
  const [user, spotlight, clubs] = await Promise.all([getCurrentUser(), getSpotlight(), getClubs(viewer)]);
  return (
    <div className="bg-canvas">
      <div className="border-line border-b bg-white">
        <div className="container-page flex items-center justify-between gap-3 py-3">
          <Link href={GUILD_PATH} className="flex items-center gap-2">
            <span
              aria-hidden
              className="bg-brand-700 grid size-8 place-items-center rounded-lg text-sm font-bold text-white"
            >
              SG
            </span>
            <span className="leading-tight">
              <span className="block text-base font-bold">Shiksha Guild</span>
              <span className="text-muted hidden text-xs sm:block">
                The network for students, teachers, parents & institutes
              </span>
            </span>
          </Link>
          <Link href="/schools" className="text-brand-700 text-sm font-medium hover:underline">
            Ratings & reviews →
          </Link>
        </div>
        <div className="container-page">
          <GuildNav variant="strip" />
        </div>
      </div>
      <div className="container-page grid gap-4 py-4 lg:grid-cols-[230px_minmax(0,1fr)_290px] lg:gap-5 lg:py-6">
        <aside className="hidden space-y-4 lg:block" aria-label="Your Guild">
          <ViewerCard viewer={viewer} signedIn={!!user} />
          <GuildNav variant="side" />
          <ClubsMini clubs={clubs} />
        </aside>
        <div className="@container min-w-0 space-y-4">{children}</div>
        <aside className="min-w-0" aria-label="Spotlight">
          <SpotlightRail spotlight={spotlight} />
        </aside>
      </div>
    </div>
  );
}
