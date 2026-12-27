"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleGuildClub } from "@/lib/actions/guild";

export function JoinClubButton({ slug, joined: initial, name }: { slug: string; joined: boolean; name: string }) {
  const router = useRouter();
  const [joined, setJoined] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        aria-pressed={joined}
        aria-label={joined ? `Leave ${name}` : `Join ${name}`}
        className={joined ? "btn-secondary px-4 py-1.5 text-sm" : "btn-primary px-4 py-1.5 text-sm"}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await toggleGuildClub(slug);
            if (!res.ok) return setError(res.error);
            setJoined(!!res.joined);
            router.refresh();
          })
        }
      >
        {joined ? "✓ Joined" : "+ Join"}
      </button>
      {error && (
        <span role="alert" className="text-xs text-red-700">
          {error}
        </span>
      )}
    </span>
  );
}
