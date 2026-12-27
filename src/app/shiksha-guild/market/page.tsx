import type { Metadata } from "next";
import { Composer } from "@/components/guild/Composer";
import { FeedToolbar, Pager } from "@/components/guild/FeedToolbar";
import { GuildPageHeader, PostList } from "@/components/guild/PostList";
import { GUILD_PATH } from "@/lib/guild/constants";
import { composerData, guildQuery } from "@/lib/guild/page-data";
import { listPosts } from "@/lib/guild/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Institute market: admissions, events & ads",
  alternates: { canonical: `${GUILD_PATH}/market` },
};

const BASE = `${GUILD_PATH}/market`;

export default async function MarketPage({ searchParams }: PageProps<"/shiksha-guild/market">) {
  const q = await guildQuery(searchParams);
  const { viewer, composerViewer, institutions } = await composerData();
  const feed = await listPosts({ query: { ...q, type: undefined, sort: undefined }, viewer, types: ["institute_ad"] });
  return (
    <>
      <GuildPageHeader
        icon="🏫"
        title="Institute Market"
        subtitle="Admissions, open days, camps and announcements from schools and nurseries."
      />
      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        Every post here is labelled <strong>Promoted · Institute Ad</strong> and links to the institute’s independent
        parent ratings, so you can check what families say before you visit.
      </p>
      <Composer
        viewer={composerViewer}
        institutions={institutions}
        defaultType="institute_ad"
        allowedTypes={["institute_ad"]}
      />
      <FeedToolbar base={BASE} q={q} showSort={false} placeholder="Admissions, open house, camp…" />
      <PostList posts={feed.posts} empty="No institute posts match" />
      <Pager base={BASE} q={q} page={feed.page} pageCount={feed.pageCount} />
    </>
  );
}
