import type { Metadata } from "next";
import { Composer } from "@/components/guild/Composer";
import { FeedToolbar, Pager } from "@/components/guild/FeedToolbar";
import { GuildPageHeader, PostList } from "@/components/guild/PostList";
import { GUILD_PATH } from "@/lib/guild/constants";
import { composerData, guildQuery } from "@/lib/guild/page-data";
import { listPosts } from "@/lib/guild/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Celebrations: results, olympiads and milestones",
  alternates: { canonical: `${GUILD_PATH}/celebrations` },
};

const BASE = `${GUILD_PATH}/celebrations`;

export default async function CelebrationsPage({ searchParams }: PageProps<"/shiksha-guild/celebrations">) {
  const q = await guildQuery(searchParams);
  const { viewer, composerViewer, institutions } = await composerData();
  const feed = await listPosts({
    query: { ...q, type: undefined, sort: q.sort === "engaged" ? "engaged" : undefined },
    viewer,
    types: ["celebration"],
  });
  return (
    <>
      <GuildPageHeader
        icon="🎉"
        title="Celebrations"
        subtitle="Exam results, olympiad wins, cultural events and teachers worth a shout-out."
      />
      <Composer
        viewer={composerViewer}
        institutions={institutions}
        defaultType="celebration"
        allowedTypes={["celebration"]}
      />
      <FeedToolbar base={BASE} q={q} showSort={false} placeholder="Olympiad, results, annual day…" />
      <PostList posts={feed.posts} empty="No celebrations yet" />
      <Pager base={BASE} q={q} page={feed.page} pageCount={feed.pageCount} />
    </>
  );
}
