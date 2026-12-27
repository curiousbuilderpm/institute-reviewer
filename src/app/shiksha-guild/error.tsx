"use client";

import Link from "next/link";

export default function GuildError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center" role="alert">
      <div aria-hidden className="grid size-12 place-items-center rounded-full bg-red-50 text-2xl">
        ⚠️
      </div>
      <h2 className="text-lg font-semibold">This part of Shiksha Guild didn’t load</h2>
      <p className="text-muted max-w-md text-sm">It’s usually temporary. Try again, or head back to the feed.</p>
      <div className="flex gap-2">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/shiksha-guild" className="btn-secondary">
          Back to feed
        </Link>
      </div>
    </div>
  );
}
