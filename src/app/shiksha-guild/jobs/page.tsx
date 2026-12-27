import type { Metadata } from "next";
import { Composer } from "@/components/guild/Composer";
import { FeedToolbar, Pager } from "@/components/guild/FeedToolbar";
import { GuildPageHeader, PostList } from "@/components/guild/PostList";
import { GUILD_PATH } from "@/lib/guild/constants";
import { composerData, guildQuery } from "@/lib/guild/page-data";
import { listPosts } from "@/lib/guild/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Teaching jobs & tuition", alternates: { canonical: `${GUILD_PATH}/jobs` } };

const BASE = `${GUILD_PATH}/jobs`;

export default async function JobsPage({ searchParams }: PageProps<"/shiksha-guild/jobs">) {
  const q = await guildQuery(searchParams);
  const { viewer, composerViewer, institutions } = await composerData();
  const feed = await listPosts({ query: { ...q, type: undefined }, viewer, types: ["job", "tuition"] });
  return (
    <>
      <GuildPageHeader
        icon="💼"
        title="Jobs & Tuition"
        subtitle="Teaching and staff roles at schools, and tutors offering or seeking classes."
      />
      <Composer
        viewer={composerViewer}
        institutions={institutions}
        defaultType="job"
        allowedTypes={["job", "tuition"]}
      />
      <FeedToolbar
        base={BASE}
        q={q}
        types={["job", "tuition"]}
        jobFilters
        showSort={false}
        placeholder="Role, school, keyword"
      />
      <PostList posts={feed.posts} empty="No jobs or tuition listings match" />
      <Pager base={BASE} q={q} page={feed.page} pageCount={feed.pageCount} />
    </>
  );
}
