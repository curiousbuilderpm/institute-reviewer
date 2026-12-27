import { avatarTone, initials } from "@/lib/guild/format";

const SIZES = { sm: "size-8 text-xs", md: "size-11 text-sm", lg: "size-20 text-2xl" } as const;

/** Initials avatar. Institutes get a rounded square, people a circle (LinkedIn convention). */
export function Avatar({
  name,
  seed,
  persona,
  size = "md",
}: {
  name: string;
  seed: string;
  persona?: string | null;
  size?: keyof typeof SIZES;
}) {
  const shape = persona === "institute" ? "rounded-xl" : "rounded-full";
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center font-bold ${shape} ${SIZES[size]} ${avatarTone(seed)}`}
    >
      {persona === "institute" ? "🏫" : initials(name)}
    </span>
  );
}
