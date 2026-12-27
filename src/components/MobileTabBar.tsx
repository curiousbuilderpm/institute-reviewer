"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const icon = {
  home: "M3 10.5 12 4l9 6.5V20h-6v-5H9v5H3z",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm10 17-5-5",
  compare: "M8 3v18M16 3v18M3 8h5M16 16h5",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z",
  guild: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 9a6 6 0 0 1 12 0M17 11a2.5 2.5 0 1 0 0-5M17.5 14a5 5 0 0 1 3.5 5",
};

/** Bottom tab bar: thumb-reachable primary nav on phones (and in the Capacitor shell). */
export function MobileTabBar({ signedIn, staff }: { signedIn: boolean; staff: boolean }) {
  const path = usePathname();
  const tabs = [
    { href: "/", label: "Home", d: icon.home },
    { href: "/schools", label: "Explore", d: icon.search },
    { href: "/compare", label: "Compare", d: icon.compare },
    { href: "/shiksha-guild", label: "Guild", d: icon.guild },
    staff
      ? { href: "/admin", label: "Moderate", d: icon.shield }
      : { href: signedIn ? "/me" : "/login", label: signedIn ? "Me" : "Sign in", d: icon.user },
  ];
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
    >
      <ul className="grid grid-cols-5">
        {tabs.map((t) => {
          const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active ? "text-brand-700" : "text-muted"}`}
                aria-current={active ? "page" : undefined}
              >
                <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={t.d} />
                </svg>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
