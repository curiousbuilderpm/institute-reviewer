import Link from "next/link";
import { cityName } from "@/lib/constants";
import {
  CELEBRATION_KINDS,
  EMPLOYMENT_TYPES,
  GUILD_PATH,
  TUITION_MODES,
  TUITION_OFFERING,
  labelOf,
  personaLabel,
  postType,
} from "@/lib/guild/constants";
import { linkHost, timeAgo } from "@/lib/guild/format";
import type { PostView } from "@/lib/guild/queries";
import { Avatar } from "./Avatar";
import { InstitutionEntityCard } from "./InstitutionEntityCard";
import { PostActions, ReportControl } from "./PostActions";

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);

export function TypeChip({ type }: { type: string }) {
  const t = postType(type);
  if (!t) return null;
  return (
    <span className={`badge shrink-0 whitespace-nowrap ${t.tone}`}>
      <span aria-hidden>{t.icon}</span>
      {t.label}
    </span>
  );
}

/** Structured facts for listings (job / tuition / ad / celebration), shown as a compact grid. */
function ListingFacts({ post }: { post: PostView }) {
  const m = post.metadata;
  let rows: [string, string | null][] = [];
  if (post.postType === "job")
    rows = [
      ["Role", str(m.role)],
      ["Type", labelOf(EMPLOYMENT_TYPES, str(m.employment))],
      ["Subjects", str(m.subjects)],
      ["Experience", str(m.experience)],
      ["Salary", str(m.salary)],
    ];
  else if (post.postType === "tuition")
    rows = [
      ["", labelOf(TUITION_OFFERING, str(m.offering))],
      ["Subjects", str(m.subjects)],
      ["Grades", str(m.grades)],
      ["Mode", labelOf(TUITION_MODES, str(m.mode))],
      ["Fee", str(m.fee)],
    ];
  else if (post.postType === "institute_ad")
    rows = [
      [
        "Date",
        str(m.eventDate)
          ? new Date(`${m.eventDate}T00:00:00`).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })
          : null,
      ],
    ];
  else if (post.postType === "celebration") rows = [["", labelOf(CELEBRATION_KINDS, str(m.kind))]];
  rows = rows.filter(([, v]) => v);
  const contact = str(m.contact);
  if (!rows.length && !contact) return null;
  return (
    <div className="bg-canvas/70 rounded-xl px-3 py-2.5 text-sm">
      <dl className="flex flex-wrap gap-x-4 gap-y-1">
        {rows.map(([k, v]) => (
          <div key={k + v} className="flex gap-1">
            {k && <dt className="text-muted">{k}:</dt>}
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      {contact && (
        <p className="border-line mt-1.5 border-t pt-1.5 text-xs">
          <span className="text-muted">How to apply / contact: </span>
          <span className="font-medium break-words">{contact}</span>
        </p>
      )}
    </div>
  );
}

export function AuthorLine({ post, now }: { post: PostView; now: Date }) {
  const persona = personaLabel(post.roleTag ?? post.author.persona);
  return (
    <div className="flex min-w-0 items-start gap-3">
      <Link href={`${GUILD_PATH}/people/${post.author.id}`} aria-label={`${post.author.name}'s profile`}>
        <Avatar name={post.author.name} seed={post.author.id} persona={post.author.persona} />
      </Link>
      <div className="min-w-0 flex-1 leading-tight">
        <p className="flex flex-wrap items-center gap-x-1.5 text-sm">
          <Link
            href={`${GUILD_PATH}/people/${post.author.id}`}
            className="hover:text-brand-700 font-semibold hover:underline"
          >
            {post.author.name}
          </Link>
          {persona && <span className="text-muted text-xs">· {persona}</span>}
        </p>
        {post.author.headline && <p className="text-muted truncate text-xs">{post.author.headline}</p>}
        <p className="text-muted mt-0.5 text-xs">
          <time dateTime={post.createdAt.toISOString()} title={post.createdAt.toLocaleString("en-IN")}>
            {timeAgo(post.createdAt, now)}
          </time>
          {post.city && <> · {cityName(post.city)}</>}
          {post.club && (
            <>
              {" · "}
              <Link href={`${GUILD_PATH}/clubs/${post.club.slug}`} className="hover:text-brand-700 hover:underline">
                {post.club.icon} {post.club.name}
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/**
 * One post in any feed. `full` renders the whole body (post page); otherwise the
 * body is clamped with a "see more" link, LinkedIn-style.
 */
export function PostCard({ post, now = new Date(), full = false }: { post: PostView; now?: Date; full?: boolean }) {
  const href = `${GUILD_PATH}/posts/${post.id}`;
  const promoted = post.postType === "institute_ad";
  const long = post.body.length > 280 || post.body.split("\n").length > 4;
  return (
    <article className="card overflow-visible" aria-labelledby={`post-${post.id}`}>
      {promoted && (
        <p className="flex items-center gap-1.5 rounded-t-2xl border-b border-amber-100 bg-amber-50/70 px-4 py-1.5 text-xs font-semibold text-amber-900">
          <span aria-hidden>📣</span> Promoted · Institute Ad
        </p>
      )}
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <AuthorLine post={post} now={now} />
          {!promoted && <TypeChip type={post.postType} />}
        </div>

        {post.status === "flagged" && (
          <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Only you can see this post for now. A moderator will review it shortly.
          </p>
        )}

        <div>
          <h3 id={`post-${post.id}`} className="text-[15px] leading-snug font-semibold">
            {full ? (
              post.title
            ) : (
              <Link href={href} className="hover:text-brand-700 hover:underline">
                {post.title}
              </Link>
            )}
          </h3>
          <p
            className={`text-ink/90 mt-1 text-sm leading-relaxed whitespace-pre-line ${!full && long ? "line-clamp-4" : ""}`}
          >
            {post.body}
          </p>
          {!full && long && (
            <Link href={href} className="text-muted hover:text-brand-700 text-sm font-medium">
              …see more
            </Link>
          )}
        </div>

        <ListingFacts post={post} />

        {post.linkUrl && (
          <a
            href={post.linkUrl}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            className="border-line hover:bg-canvas flex items-center gap-3 rounded-xl border px-3 py-2 text-sm"
          >
            <span aria-hidden className="bg-canvas grid size-8 place-items-center rounded-lg">
              🔗
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{str(post.metadata.cta) ?? "Open link"}</span>
              <span className="text-muted block truncate text-xs">{linkHost(post.linkUrl)}</span>
            </span>
          </a>
        )}

        {post.tags.length > 0 && (
          <p className="flex flex-wrap gap-x-2 gap-y-1 text-sm">
            {post.tags.map((t) => (
              <Link
                key={t}
                href={`${GUILD_PATH}?q=${encodeURIComponent(t)}`}
                className="text-brand-700 font-medium hover:underline"
              >
                #{t}
              </Link>
            ))}
          </p>
        )}

        {post.institution && <InstitutionEntityCard inst={post.institution} compact={!full && !promoted} />}
      </div>
      <div className="px-4 pb-2">
        <PostActions
          postId={post.id}
          href={href}
          reaction={post.viewerReaction}
          byType={post.reactions.byType}
          total={post.reactions.total}
          commentCount={post.commentCount}
          saved={post.viewerSaved}
        />
        {!post.isMine && (
          <div className="flex justify-end pt-1">
            <ReportControl postId={post.id} />
          </div>
        )}
      </div>
    </article>
  );
}
