import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { Composer } from "@/components/guild/Composer";
import { ActiveFilters, FeedToolbar, Pager } from "@/components/guild/FeedToolbar";
import { PostList } from "@/components/guild/PostList";
import { getDb } from "@/db/client";
import { institutions } from "@/db/schema";
import { GUILD_PATH, GUILD_POST_TYPE_KEYS } from "@/lib/guild/constants";
import { composerData, guildQuery } from "@/lib/guild/page-data";
import { listPosts } from "@/lib/guild/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Shiksha Guild: the network for students, teachers, parents and schools" },
  alternates: { canonical: GUILD_PATH },
};

export default async function GuildFeedPage({ searchParams }: PageProps<"/shiksha-guild">) {
  const q = await guildQuery(searchParams);
  const { viewer, composerViewer, institutions: options } = await composerData();
  const feed = await listPosts({ query: q, viewer });
  let institutionName: string | null = null;
  if (q.institution) {
    const db = await getDb();
    institutionName =
      (await db.query.institutions.findFirst({ where: eq(institutions.slug, q.institution), columns: { name: true } }))
        ?.name ?? null;
  }
  return (
    <>
      <h1 className="sr-only">Shiksha Guild feed</h1>
      <Composer viewer={composerViewer} institutions={options} />
      <FeedToolbar base={GUILD_PATH} q={q} types={[...GUILD_POST_TYPE_KEYS]} />
      <ActiveFilters base={GUILD_PATH} q={q} institutionName={institutionName} />
      <PostList posts={feed.posts} empty="No posts match these filters" />
      <Pager base={GUILD_PATH} q={q} page={feed.page} pageCount={feed.pageCount} />
    </>
  );
}
