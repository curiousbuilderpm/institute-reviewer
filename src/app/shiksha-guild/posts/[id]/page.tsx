import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CommentThread } from "@/components/guild/Comments";
import { PostCard } from "@/components/guild/PostCard";
import { GUILD_PATH, postType } from "@/lib/guild/constants";
import { getGuildViewer } from "@/lib/guild/identity";
import { getComments, getPost } from "@/lib/guild/queries";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: PageProps<"/shiksha-guild/posts/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!UUID.test(id)) return { title: "Post not found" };
  const post = await getPost(id, null);
  if (!post) return { title: "Post not found", robots: { index: false } };
  return {
    title: post.title,
    description: post.body.slice(0, 160),
    alternates: { canonical: `${GUILD_PATH}/posts/${post.id}` },
  };
}

export default async function PostPage({ params }: PageProps<"/shiksha-guild/posts/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const viewer = await getGuildViewer();
  const post = await getPost(id, viewer);
  if (!post) notFound();
  const comments = await getComments(post.id, viewer);
  const t = postType(post.postType);
  return (
    <>
      <nav className="text-muted text-sm" aria-label="Breadcrumb">
        <Link href={GUILD_PATH} className="hover:text-brand-700">
          Shiksha Guild
        </Link>{" "}
        / {t?.plural ?? "Post"}
      </nav>
      <PostCard post={post} full />
      <section id="comments" className="card scroll-mt-24 p-4" aria-labelledby="comments-h">
        <h2 id="comments-h" className="mb-3 text-sm font-semibold">
          Comments {post.commentCount > 0 && <span className="text-muted">({post.commentCount})</span>}
        </h2>
        <CommentThread
          postId={post.id}
          comments={comments}
          viewer={viewer ? { id: viewer.id, name: viewer.displayName, persona: viewer.personaTag } : null}
        />
      </section>
    </>
  );
}
