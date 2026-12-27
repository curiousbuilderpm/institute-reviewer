"use client";

import { useSyncExternalStore } from "react";
import { MAX_COMPARE } from "@/lib/constants";
import { getCompare, getServerCompare, setCompare, subscribeCompare } from "./compare-store";

export function CompareToggle({ slug, name }: { slug: string; name: string }) {
  const items = useSyncExternalStore(subscribeCompare, getCompare, getServerCompare);
  const on = items.some((i) => i.slug === slug);
  const full = !on && items.length >= MAX_COMPARE;
  return (
    <label className={`flex cursor-pointer items-center gap-2 text-sm font-medium ${full ? "opacity-50" : ""}`} title={full ? `You can compare up to ${MAX_COMPARE}` : undefined}>
      <input
        type="checkbox"
        className="size-4 accent-brand-700"
        checked={on}
        disabled={full}
        onChange={() => setCompare(on ? items.filter((i) => i.slug !== slug) : [...items, { slug, name }])}
      />
      Compare
    </label>
  );
}
