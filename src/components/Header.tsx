import Link from "next/link";
import { getCurrentUser, isStaff } from "@/lib/auth/session";
import { SITE } from "@/lib/constants";
import { MobileTabBar } from "./MobileTabBar";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-brand-800">
      <span aria-hidden className="grid size-8 place-items-center rounded-xl bg-brand-700 text-white">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 10.5 12 4l9 6.5M5 9.5V20h14V9.5M10 20v-5h4v5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="text-lg">{SITE.name}</span>
    </Link>
  );
}

export async function Header() {
  const user = await getCurrentUser();
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="container-page flex h-14 items-center justify-between gap-4">
          <Logo />
          <nav className="hidden items-center gap-1 text-sm font-medium sm:flex" aria-label="Main">
            <Link href="/schools" className="rounded-lg px-3 py-2 hover:bg-canvas">Explore</Link>
            <Link href="/compare" className="rounded-lg px-3 py-2 hover:bg-canvas">Compare</Link>
            <Link href="/shiksha-guild" className="rounded-lg px-3 py-2 hover:bg-canvas">Shiksha Guild</Link>
            {isStaff(user) && (
              <Link href="/admin" className="rounded-lg px-3 py-2 hover:bg-canvas">Moderation</Link>
            )}
            {user ? (
              <Link href="/me" className="rounded-lg px-3 py-2 hover:bg-canvas">My account</Link>
            ) : (
              <Link href="/login" className="rounded-lg px-3 py-2 hover:bg-canvas">Sign in</Link>
            )}
            <Link href="/reviews/new" className="btn-primary ml-2 py-2">Write a review</Link>
          </nav>
          <Link href="/reviews/new" className="btn-primary px-3 py-1.5 text-xs sm:hidden">Review</Link>
        </div>
      </header>
      <MobileTabBar signedIn={!!user} staff={isStaff(user)} />
    </>
  );
}
