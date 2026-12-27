/**
 * Pure helpers for the Guild feed: ranking, relative time, avatars.
 * Kept dependency-free so they are unit-tested and identical on every page.
 */

/**
 * "Most engaged": reactions + 2 × comments (a comment costs more effort),
 * decayed gently by age so a busy post from last week can still beat a quiet
 * one from today, but a viral post from last year does not sit on top forever.
 * Half-life ≈ 5 days.
 */
export function engagementScore(reactions: number, comments: number, ageHours: number): number {
  const raw = reactions + 2 * comments;
  return raw * Math.pow(0.5, Math.max(0, ageHours) / 120);
}

export function timeAgo(date: Date, now = new Date()): string {
  const s = Math.max(0, Math.round((now.getTime() - date.getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  const w = Math.floor(d / 7);
  if (d < 30) return `${w}w`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo}mo`;
  return `${Math.floor(d / 365)}y`;
}

export function initials(name: string): string {
  const parts = name
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

const TONES = [
  "bg-brand-100 text-brand-800",
  "bg-sky-100 text-sky-800",
  "bg-violet-100 text-violet-800",
  "bg-amber-100 text-amber-900",
  "bg-pink-100 text-pink-800",
  "bg-indigo-100 text-indigo-800",
];

/** Stable avatar colour per identity. */
export function avatarTone(seed: string): string {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

/** Display host for a link card: "https://www.example.org/a/b" → "example.org". */
export function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
