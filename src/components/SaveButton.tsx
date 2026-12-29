"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleSaved } from "@/lib/actions/reviews";

export function SaveButton({
  institutionId,
  initial,
  variant = "default",
}: {
  institutionId: string;
  initial: boolean;
  /** "overlay" sits on a card cover (Airbnb wishlist heart). */
  variant?: "default" | "overlay";
}) {
  const [saved, setSaved] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  const path = usePathname();
  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={saved}
      aria-label={saved ? "Remove from shortlist" : "Save to shortlist"}
      title={saved ? "Saved to your shortlist" : "Save to shortlist"}
      onClick={() =>
        start(async () => {
          setSaved((s) => !s); // optimistic
          const res = await toggleSaved(institutionId);
          if (!res.ok) {
            setSaved((s) => !s);
            if (res.error === "AUTH_REQUIRED") router.push(`/login?next=${encodeURIComponent(path)}`);
          }
        })
      }
      className={
        variant === "overlay"
          ? `grid size-9 shrink-0 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-105 active:scale-95 ${saved ? "text-rose-600" : "text-ink/70 hover:text-rose-600"}`
          : `grid size-10 shrink-0 place-items-center rounded-full border transition ${saved ? "border-rose-200 bg-rose-50 text-rose-600" : "border-line bg-white text-muted hover:text-rose-600"}`
      }
    >
      <svg viewBox="0 0 24 24" className="size-5" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
