"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { reportGuildContent, toggleGuildBookmark, toggleGuildReaction } from "@/lib/actions/guild";
import { REPORT_REASONS } from "@/lib/constants";
import { GUILD_REACTIONS, type GuildReaction } from "@/lib/guild/constants";

type Props = {
  postId: string;
  href: string;
  reaction: GuildReaction | null;
  byType: Partial<Record<GuildReaction, number>>;
  total: number;
  commentCount: number;
  saved: boolean;
};

const R = Object.fromEntries(GUILD_REACTIONS.map((r) => [r.key, r])) as Record<
  GuildReaction,
  (typeof GUILD_REACTIONS)[number]
>;

/** Reactions, comment link, save, share and report. Optimistic, reconciled with the server result. */
export function PostActions({
  postId,
  href,
  reaction: initialReaction,
  byType: initialByType,
  total: initialTotal,
  commentCount,
  saved: initialSaved,
}: Props) {
  const [reaction, setReaction] = useState(initialReaction);
  const [byType, setByType] = useState(initialByType);
  const [total, setTotal] = useState(initialTotal);
  const [saved, setSaved] = useState(initialSaved);
  const [picker, setPicker] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [, start] = useTransition();

  function react(type: GuildReaction) {
    setPicker(false);
    const prev = { reaction, byType, total };
    const next = { ...byType };
    if (reaction) next[reaction] = Math.max(0, (next[reaction] ?? 1) - 1);
    const removing = reaction === type;
    if (!removing) next[type] = (next[type] ?? 0) + 1;
    setByType(next);
    setTotal(total + (removing ? -1 : reaction ? 0 : 1));
    setReaction(removing ? null : type);
    start(async () => {
      const res = await toggleGuildReaction({ postId, type });
      if (!res.ok) {
        setReaction(prev.reaction);
        setByType(prev.byType);
        setTotal(prev.total);
        setNote(res.error);
      }
    });
  }

  function save() {
    setSaved(!saved);
    start(async () => {
      const res = await toggleGuildBookmark(postId);
      if (res.ok) setSaved(!!res.saved);
      else setSaved(saved);
    });
  }

  async function share() {
    const url = new URL(href, window.location.origin).toString();
    try {
      if (navigator.share) await navigator.share({ url });
      else {
        await navigator.clipboard.writeText(url);
        setNote("Link copied");
      }
    } catch {
      /* user cancelled the share sheet */
    }
  }

  const top = (Object.entries(byType) as [GuildReaction, number][])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  return (
    <div className="text-sm">
      {(total > 0 || commentCount > 0) && (
        <div className="text-muted flex items-center justify-between pb-2 text-xs">
          <span className="flex items-center gap-1">
            {top.length > 0 && (
              <span aria-hidden className="flex -space-x-1">
                {top.map(([k]) => (
                  <span
                    key={k}
                    className="ring-line grid size-5 place-items-center rounded-full bg-white text-[11px] ring-1"
                  >
                    {R[k].icon}
                  </span>
                ))}
              </span>
            )}
            {total > 0 && <span>{total}</span>}
          </span>
          {commentCount > 0 && (
            <Link href={`${href}#comments`} className="hover:text-brand-700 hover:underline">
              {commentCount} comment{commentCount > 1 ? "s" : ""}
            </Link>
          )}
        </div>
      )}
      <div className="border-line relative grid grid-cols-4 border-t pt-1">
        <div className="flex">
          <button
            type="button"
            onClick={() => react(reaction ?? "like")}
            aria-pressed={!!reaction}
            className={`hover:bg-canvas flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 font-medium ${reaction ? "text-brand-700" : "text-muted"}`}
          >
            <span aria-hidden>{reaction ? R[reaction].icon : "👍"}</span>
            <span className="hidden sm:inline">{reaction ? R[reaction].label : "Like"}</span>
          </button>
          <button
            type="button"
            onClick={() => setPicker(!picker)}
            aria-expanded={picker}
            aria-label="Choose a reaction"
            className="text-muted hover:bg-canvas rounded-lg px-1.5"
          >
            ▾
          </button>
        </div>
        {picker && (
          <div
            role="menu"
            className="border-line absolute bottom-12 left-0 z-10 flex gap-1 rounded-full border bg-white p-1.5 shadow-lg"
          >
            {GUILD_REACTIONS.map((r) => (
              <button
                key={r.key}
                type="button"
                role="menuitem"
                onClick={() => react(r.key)}
                title={r.label}
                aria-label={r.label}
                className={`hover:bg-canvas grid size-9 place-items-center rounded-full text-lg transition hover:-translate-y-0.5 ${reaction === r.key ? "bg-brand-50" : ""}`}
              >
                {r.icon}
              </button>
            ))}
          </div>
        )}
        <Link
          href={`${href}#comments`}
          className="text-muted hover:bg-canvas flex items-center justify-center gap-1.5 rounded-lg py-2 font-medium"
        >
          <span aria-hidden>💬</span>
          <span className="hidden sm:inline">Comment</span>
        </Link>
        <button
          type="button"
          onClick={save}
          aria-pressed={saved}
          className={`hover:bg-canvas flex items-center justify-center gap-1.5 rounded-lg py-2 font-medium ${saved ? "text-brand-700" : "text-muted"}`}
        >
          <span aria-hidden>{saved ? "🔖" : "📑"}</span>
          <span className="hidden sm:inline">{saved ? "Saved" : "Save"}</span>
        </button>
        <button
          type="button"
          onClick={share}
          className="text-muted hover:bg-canvas flex items-center justify-center gap-1.5 rounded-lg py-2 font-medium"
        >
          <span aria-hidden>↗</span>
          <span className="hidden sm:inline">Share</span>
        </button>
      </div>
      {note && (
        <p role="status" className="text-muted pt-1 text-center text-xs">
          {note}
        </p>
      )}
    </div>
  );
}

/** Small report control, used on posts and comments. */
export function ReportControl({ postId, commentId }: { postId?: string; commentId?: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("offensive");
  const [details, setDetails] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (msg) return <span className="text-muted text-xs">{msg}</span>;
  return (
    <span className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="text-muted hover:text-ink text-xs hover:underline"
        aria-expanded={open}
      >
        Report
      </button>
      {open && (
        <span className="border-line absolute right-0 z-20 mt-1 block w-64 space-y-2 rounded-xl border bg-white p-3 text-left shadow-lg">
          <label className="block text-xs font-medium">
            Why?
            <select className="input mt-1 py-1.5 text-sm" value={reason} onChange={(e) => setReason(e.target.value)}>
              {REPORT_REASONS.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          <textarea
            className="input min-h-16 py-1.5 text-sm"
            placeholder="Anything we should know? (optional)"
            maxLength={500}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
          />
          <span className="flex justify-end gap-2">
            <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              disabled={pending}
              className="btn-primary px-3 py-1 text-xs"
              onClick={() =>
                start(async () => {
                  const res = await reportGuildContent({ postId, commentId, reason, details: details || undefined });
                  setMsg(res.ok ? (res.message ?? "Reported") : res.error);
                })
              }
            >
              Send report
            </button>
          </span>
        </span>
      )}
    </span>
  );
}
