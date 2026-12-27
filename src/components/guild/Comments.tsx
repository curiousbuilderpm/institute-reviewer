"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addGuildComment } from "@/lib/actions/guild";
import { GUILD_LIMITS } from "@/lib/guild/constants";
import { timeAgo } from "@/lib/guild/format";
import type { CommentView } from "@/lib/guild/queries";
import { Avatar } from "./Avatar";
import { ReportControl } from "./PostActions";

type Viewer = { id: string; name: string; persona: string | null } | null;

export function CommentForm({
  postId,
  parentId,
  viewer,
  onDone,
  autoFocus,
}: {
  postId: string;
  parentId?: string;
  viewer: Viewer;
  onDone?: () => void;
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex items-start gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        setError(null);
        start(async () => {
          const res = await addGuildComment({
            postId,
            parentId: parentId ?? "",
            body: String(fd.get("body") ?? ""),
            displayName: String(fd.get("displayName") ?? viewer?.name ?? ""),
          });
          if (!res.ok) return setError(res.error);
          form.reset();
          setNote(res.message ?? null);
          router.refresh();
          onDone?.();
        });
      }}
    >
      {viewer ? (
        <Avatar name={viewer.name} seed={viewer.id} persona={viewer.persona} size="sm" />
      ) : (
        <Avatar name="You" seed="guest" size="sm" />
      )}
      <div className="min-w-0 flex-1 space-y-2">
        {!viewer && (
          <input
            name="displayName"
            className="input py-2 text-sm"
            required
            minLength={2}
            maxLength={GUILD_LIMITS.displayName}
            placeholder="Your name"
            aria-label="Your name"
          />
        )}
        <div className="flex gap-2">
          <textarea
            name="body"
            required
            maxLength={GUILD_LIMITS.comment}
            rows={1}
            autoFocus={autoFocus}
            className="input min-h-10 flex-1 resize-y rounded-2xl py-2 text-sm"
            placeholder={parentId ? "Write a reply…" : "Add a comment…"}
            aria-label={parentId ? "Reply" : "Comment"}
          />
          <button type="submit" disabled={pending} className="btn-primary shrink-0 self-start px-4 py-2 text-sm">
            {pending ? "…" : parentId ? "Reply" : "Post"}
          </button>
        </div>
        {error && (
          <p role="alert" className="text-xs text-red-700">
            {error}
          </p>
        )}
        {note && (
          <p role="status" className="text-muted text-xs">
            {note}
          </p>
        )}
      </div>
    </form>
  );
}

function CommentItem({
  c,
  postId,
  viewer,
  now,
  canReply,
}: {
  c: CommentView;
  postId: string;
  viewer: Viewer;
  now: Date;
  canReply: boolean;
}) {
  const [replying, setReplying] = useState(false);
  return (
    <li className="flex items-start gap-2">
      <Avatar name={c.authorName} seed={c.authorId} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="bg-canvas rounded-2xl rounded-tl-sm px-3 py-2">
          <p className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold">{c.authorName}</span>
            <time className="text-muted" dateTime={new Date(c.createdAt).toISOString()}>
              {timeAgo(new Date(c.createdAt), now)}
            </time>
          </p>
          <p className="mt-0.5 text-sm whitespace-pre-line">{c.body}</p>
          {c.status === "flagged" && (
            <p className="mt-1 text-xs text-amber-800">Only you can see this until a moderator reviews it.</p>
          )}
        </div>
        <div className="mt-1 flex gap-3 pl-2 text-xs">
          {canReply && (
            <button
              type="button"
              onClick={() => setReplying(!replying)}
              className="text-muted hover:text-ink font-medium"
            >
              Reply
            </button>
          )}
          {!c.isMine && <ReportControl commentId={c.id} />}
        </div>
        {c.replies.length > 0 && (
          <ul className="mt-2 space-y-2">
            {c.replies.map((r) => (
              <CommentItem key={r.id} c={r} postId={postId} viewer={viewer} now={now} canReply={false} />
            ))}
          </ul>
        )}
        {replying && (
          <div className="mt-2">
            <CommentForm postId={postId} parentId={c.id} viewer={viewer} onDone={() => setReplying(false)} autoFocus />
          </div>
        )}
      </div>
    </li>
  );
}

/** Comments with one level of replies (LinkedIn-style). */
export function CommentThread({
  postId,
  comments,
  viewer,
}: {
  postId: string;
  comments: CommentView[];
  viewer: Viewer;
}) {
  const now = new Date();
  return (
    <div className="space-y-4">
      <CommentForm postId={postId} viewer={viewer} />
      {comments.length === 0 ? (
        <p className="text-muted text-sm">No comments yet. Start the conversation.</p>
      ) : (
        <ul className="space-y-3">
          {comments.map((c) => (
            <CommentItem key={c.id} c={c} postId={postId} viewer={viewer} now={now} canReply />
          ))}
        </ul>
      )}
    </div>
  );
}
