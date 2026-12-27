/**
 * Shiksha Guild (REQ-001, issue #6): shared constants for the DB schema,
 * validation, seed and UI. Kept free of server-only imports.
 */

export const GUILD_PATH = "/shiksha-guild";

export const GUILD_POST_TYPES = [
  { key: "job", label: "Job", plural: "Jobs", icon: "💼", tone: "bg-sky-50 text-sky-800" },
  { key: "tuition", label: "Tuition", plural: "Tuition", icon: "📚", tone: "bg-violet-50 text-violet-800" },
  {
    key: "institute_ad",
    label: "Institute Ad",
    plural: "Institute ads",
    icon: "🏫",
    tone: "bg-amber-50 text-amber-900",
  },
  { key: "celebration", label: "Celebration", plural: "Celebrations", icon: "🎉", tone: "bg-pink-50 text-pink-800" },
  {
    key: "club_update",
    label: "Club Update",
    plural: "Club updates",
    icon: "🧩",
    tone: "bg-indigo-50 text-indigo-800",
  },
  { key: "discussion", label: "Discussion", plural: "Discussions", icon: "💬", tone: "bg-brand-50 text-brand-800" },
] as const;
export type GuildPostType = (typeof GUILD_POST_TYPES)[number]["key"];
export const GUILD_POST_TYPE_KEYS = GUILD_POST_TYPES.map((t) => t.key) as [GuildPostType, ...GuildPostType[]];
export const postType = (key: string) => GUILD_POST_TYPES.find((t) => t.key === key);

/** Self-declared and optional. Never verified, never used to block an action (V1). */
export const GUILD_PERSONAS = [
  { key: "teacher", label: "Teacher" },
  { key: "parent", label: "Parent" },
  { key: "student", label: "Student" },
  { key: "staff", label: "Staff" },
  { key: "institute", label: "Institute" },
] as const;
export type GuildPersona = (typeof GUILD_PERSONAS)[number]["key"];
export const GUILD_PERSONA_KEYS = GUILD_PERSONAS.map((p) => p.key) as [GuildPersona, ...GuildPersona[]];
export const personaLabel = (key: string | null | undefined) =>
  GUILD_PERSONAS.find((p) => p.key === key)?.label ?? null;

export const GUILD_REACTIONS = [
  { key: "like", label: "Like", icon: "👍" },
  { key: "celebrate", label: "Celebrate", icon: "🎉" },
  { key: "insightful", label: "Insightful", icon: "💡" },
  { key: "support", label: "Support", icon: "🤝" },
] as const;
export type GuildReaction = (typeof GUILD_REACTIONS)[number]["key"];
export const GUILD_REACTION_KEYS = GUILD_REACTIONS.map((r) => r.key) as [GuildReaction, ...GuildReaction[]];

export const GUILD_CLUB_CATEGORIES = [
  { key: "hobby", label: "Hobby" },
  { key: "gaming", label: "Gaming" },
  { key: "book", label: "Books" },
  { key: "networking", label: "Networking" },
] as const;
export type GuildClubCategory = (typeof GUILD_CLUB_CATEGORIES)[number]["key"];
export const GUILD_CLUB_CATEGORY_KEYS = GUILD_CLUB_CATEGORIES.map((c) => c.key) as [
  GuildClubCategory,
  ...GuildClubCategory[],
];

/** The four V1 clubs. Seeded; new clubs are added by staff (no user-created clubs in V1). */
export const GUILD_CLUBS = [
  {
    slug: "gaming-club",
    name: "Gaming Club",
    category: "gaming",
    icon: "🎮",
    description: "Chess, quiz leagues, e-sports teams and game design. Find teammates across schools.",
  },
  {
    slug: "hobby-club",
    name: "Hobby Club",
    category: "hobby",
    icon: "🛠️",
    description: "Smart learning, science projects, robotics, art and maker showcases.",
  },
  {
    slug: "book-club",
    name: "Book Club",
    category: "book",
    icon: "📖",
    description: "Reading lists, monthly picks, discussions and recommendations for every age.",
  },
  {
    slug: "inter-school-networking",
    name: "Inter-School Networking",
    category: "networking",
    icon: "🌐",
    description:
      "Students, teachers and parents connecting across schools: mentors, events, college and career readiness.",
  },
] as const satisfies readonly {
  slug: string;
  name: string;
  category: GuildClubCategory;
  icon: string;
  description: string;
}[];

export const EMPLOYMENT_TYPES = [
  { key: "full_time", label: "Full-time" },
  { key: "part_time", label: "Part-time" },
  { key: "contract", label: "Contract" },
  { key: "internship", label: "Internship" },
] as const;

export const TUITION_MODES = [
  { key: "online", label: "Online" },
  { key: "offline", label: "In person" },
  { key: "hybrid", label: "Hybrid" },
] as const;

export const TUITION_OFFERING = [
  { key: "offering", label: "Tutor offering classes" },
  { key: "seeking", label: "Looking for a tutor" },
] as const;

export const CELEBRATION_KINDS = [
  { key: "milestone", label: "Milestone" },
  { key: "exam", label: "Exam result" },
  { key: "olympiad", label: "Olympiad / competition" },
  { key: "cultural", label: "Cultural event" },
  { key: "teacher_spotlight", label: "Teacher spotlight" },
] as const;

export const GUILD_SORTS = [
  { key: "recent", label: "Recent" },
  { key: "engaged", label: "Most engaged" },
  { key: "jobs", label: "Jobs & Tuition" },
  { key: "celebrations", label: "Celebrations" },
] as const;
export type GuildSort = (typeof GUILD_SORTS)[number]["key"];

/** A post or comment with this many open reports is hidden until a moderator looks. */
export const GUILD_REPORT_HIDE_THRESHOLD = 3;

export const GUILD_LIMITS = {
  title: 140,
  body: 3000,
  comment: 1500,
  tags: 5,
  displayName: 60,
  headline: 120,
  bridgeNotes: 1500,
} as const;

export function labelOf<T extends readonly { key: string; label: string }[]>(list: T, key: string | null | undefined) {
  return list.find((x) => x.key === key)?.label ?? null;
}
