import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/guild/Avatar";
import { Composer } from "@/components/guild/Composer";
import { Pager } from "@/components/guild/FeedToolbar";
import { JoinClubButton } from "@/components/guild/JoinClubButton";
import { PostList } from "@/components/guild/PostList";
import { GUILD_PATH, personaLabel } from "@/lib/guild/constants";
import { composerData, guildQuery } from "@/lib/guild/page-data";
import { getClubMembers, getClubs, listPosts } from "@/lib/guild/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/shiksha-guild/clubs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const club = (await getClubs(null)).find((c) => c.slug === slug);
  return club ? { title: club.name, description: club.description } : { title: "Club not found" };
}

export default async function ClubPage({ params, searchParams }: PageProps<"/shiksha-guild/clubs/[slug]">) {
  const { slug } = await params;
  const q = await guildQuery(searchParams);
  const { viewer, composerViewer, institutions } = await composerData();
  const club = (await getClubs(viewer)).find((c) => c.slug === slug);
  if (!club) notFound();
  const [feed, members] = await Promise.all([
    listPosts({ query: { page: q.page }, viewer, clubSlug: slug }),
    getClubMembers(slug, 8),
  ]);
  const base = `${GUILD_PATH}/clubs/${slug}`;
  return (
    <>
      <section className="card overflow-hidden">
        <div className="from-brand-700 h-16 bg-gradient-to-r to-indigo-600" />
        <div className="-mt-8 flex flex-wrap items-end justify-between gap-3 px-4 pb-4">
          <div className="flex items-end gap-3">
            <span
              aria-hidden
              className="bg-brand-50 grid size-16 place-items-center rounded-2xl border-4 border-white text-3xl"
            >
              {club.icon}
            </span>
            <div className="pb-1">
              <h1 className="text-lg font-bold">{club.name}</h1>
              <p className="text-muted text-xs">
                {club.memberCount} member{club.memberCount === 1 ? "" : "s"} · {club.postCount} post
                {club.postCount === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          <JoinClubButton slug={club.slug} joined={club.joined} name={club.name} />
        </div>
        <p className="px-4 pb-4 text-sm">{club.description}</p>
        {members.length > 0 && (
          <div className="border-line border-t px-4 py-3">
            <h2 className="text-muted text-xs font-semibold">Recently joined</h2>
            <ul className="mt-2 flex flex-wrap gap-3">
              {members.map((m) => (
                <li key={m.id}>
                  <Link
                    href={`${GUILD_PATH}/people/${m.id}`}
                    className="hover:text-brand-700 flex items-center gap-2 text-sm"
                  >
                    <Avatar name={m.name} seed={m.id} persona={m.persona} size="sm" />
                    <span className="leading-tight">
                      <span className="block font-medium">{m.name}</span>
                      <span className="text-muted block text-xs">{personaLabel(m.persona) ?? "Member"}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
      <Composer
        viewer={composerViewer}
        institutions={institutions}
        defaultType="club_update"
        defaultClub={club.slug}
        allowedTypes={["club_update", "discussion", "celebration"]}
      />
      <PostList posts={feed.posts} empty={`No posts in ${club.name} yet`} />
      <Pager base={base} q={q} page={feed.page} pageCount={feed.pageCount} />
    </>
  );
}
