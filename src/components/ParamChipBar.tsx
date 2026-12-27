"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { DETAIL_PARAMETERS } from "@/lib/constants";

/**
 * "What matters to you?" — selecting parameters re-ranks results by a
 * Bayesian-weighted average of just those parameters (see lib/scoring.ts).
 * State lives in the URL (?params=fees,safety) so it is shareable and SSR-able.
 */
export function ParamChipBar({ basePath, label = "What matters most to you?" }: { basePath?: string; label?: string }) {
  const sp = useSearchParams();
  const path = usePathname();
  const router = useRouter();
  const [pending, start] = useTransition();
  const selected = new Set((sp.get("params") ?? "").split(",").filter(Boolean));

  function toggle(key: string) {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    const q = new URLSearchParams(sp.toString());
    if (next.size) q.set("params", [...next].join(","));
    else q.delete("params");
    q.delete("page");
    if (next.size && !q.get("sort")) q.delete("sort");
    start(() => router.push(`${basePath ?? path}?${q.toString()}`, { scroll: false }));
  }

  return (
    <div aria-busy={pending}>
      <p className="mb-2 text-sm font-medium text-muted">{label}</p>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {DETAIL_PARAMETERS.map((p) => {
          const on = selected.has(p.key);
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => toggle(p.key)}
              aria-pressed={on}
              title={p.description}
              className={on ? "chip-on" : "chip-off"}
            >
              {on && <span aria-hidden>✓</span>}
              {p.short}
            </button>
          );
        })}
      </div>
    </div>
  );
}
