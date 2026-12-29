import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui";
import type { PostView } from "@/lib/guild/queries";
import { PostCard } from "./PostCard";

export function PostList({ posts, empty, emptyAction }: { posts: PostView[]; empty: string; emptyAction?: ReactNode }) {
  if (!posts.length)
    return (
      <EmptyState art="posts" title={empty} action={emptyAction}>
        Try clearing a filter, or be the first to post.
      </EmptyState>
    );
  const now = new Date();
  return (
    <div className="space-y-3">
      {posts.map((p) => (
        <PostCard key={p.id} post={p} now={now} />
      ))}
    </div>
  );
}

export function GuildPageHeader({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string;
  subtitle: string;
  icon: string;
  children?: ReactNode;
}) {
  return (
    <header className="card flex items-start gap-3 p-4">
      <span aria-hidden className="bg-brand-50 grid size-11 shrink-0 place-items-center rounded-xl text-2xl">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <h1 className="text-lg font-bold">{title}</h1>
        <p className="text-muted text-sm">{subtitle}</p>
      </div>
      {children}
    </header>
  );
}
