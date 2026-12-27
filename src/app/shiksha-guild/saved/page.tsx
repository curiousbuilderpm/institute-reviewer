import type { Metadata } from "next";
import Link from "next/link";
import { Pager } from "@/components/guild/FeedToolbar";
import { GuildPageHeader, PostList } from "@/components/guild/PostList";
import { GUILD_PATH } from "@/lib/guild/constants";
import { getGuildViewer } from "@/lib/guild/identity";
import { guildQuery } from "@/lib/guild/page-data";
import { listPosts } from "@/lib/guild/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Saved posts", robots: { index: false } };

const BASE = `${GUILD_PATH}/saved`;

export default async function SavedPage({ searchParams }: PageProps<"/shiksha-guild/saved">) {
  const q = await guildQuery(searchParams);
  const viewer = await getGuildViewer();
  const feed = viewer ? await listPosts({ query: { page: q.page }, viewer, savedBy: viewer.id }) : null;
  return (
    <>
      <GuildPageHeader icon="🔖" title="Saved" subtitle="Posts you bookmarked. Only you can see this list." />
      <PostList
        posts={feed?.posts ?? []}
        empty="Nothing saved yet"
        emptyAction={
          <Link href={GUILD_PATH} className="btn-primary">
            Browse the feed
          </Link>
        }
      />
      {feed && <Pager base={BASE} q={q} page={feed.page} pageCount={feed.pageCount} />}
    </>
  );
}
