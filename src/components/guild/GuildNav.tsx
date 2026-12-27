"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { GUILD_PATH } from "@/lib/guild/constants";

export const GUILD_SECTIONS = [
  { href: GUILD_PATH, label: "Feed", icon: "🏠" },
  { href: `${GUILD_PATH}/jobs`, label: "Jobs & Tuition", icon: "💼" },
  { href: `${GUILD_PATH}/market`, label: "Institute Market", icon: "🏫" },
  { href: `${GUILD_PATH}/clubs`, label: "Clubs & Networking", icon: "🧩" },
  { href: `${GUILD_PATH}/celebrations`, label: "Celebrations", icon: "🎉" },
  { href: `${GUILD_PATH}/saved`, label: "Saved", icon: "🔖" },
] as const;

function isActive(path: string, href: string) {
  if (href === GUILD_PATH) return path === GUILD_PATH || path.startsWith(`${GUILD_PATH}/posts`);
  return path.startsWith(href);
}

/** Guild sub-navigation: a vertical list on desktop, a scrollable tab strip on phones. */
export function GuildNav({ variant }: { variant: "side" | "strip" }) {
  const path = usePathname();
  const strip = useRef<HTMLElement>(null);
  // Keep the active tab visible in the scrolling strip on phones.
  useEffect(() => {
    strip.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [path]);
  if (variant === "strip")
    return (
      <nav
        ref={strip}
        aria-label="Shiksha Guild sections"
        className="no-scrollbar border-line -mx-4 overflow-x-auto border-b bg-white px-4 lg:hidden"
      >
        <ul className="flex gap-1">
          {GUILD_SECTIONS.map((s) => {
            const on = isActive(path, s.href);
            return (
              <li key={s.href}>
                <Link
                  href={s.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex items-center gap-1.5 border-b-2 px-3 py-3 text-sm font-medium whitespace-nowrap ${on ? "border-brand-700 text-brand-800" : "text-muted hover:text-ink border-transparent"}`}
                >
                  <span aria-hidden>{s.icon}</span>
                  {s.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  return (
    <nav aria-label="Shiksha Guild sections" className="card p-2">
      <ul className="space-y-0.5">
        {GUILD_SECTIONS.map((s) => {
          const on = isActive(path, s.href);
          return (
            <li key={s.href}>
              <Link
                href={s.href}
                aria-current={on ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium ${on ? "bg-brand-50 text-brand-800" : "text-ink hover:bg-canvas"}`}
              >
                <span aria-hidden className="w-5 text-center">
                  {s.icon}
                </span>
                {s.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
