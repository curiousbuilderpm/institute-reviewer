"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { MAX_COMPARE } from "@/lib/constants";
import { getCompare, getServerCompare, setCompare, subscribeCompare } from "./compare-store";

export function CompareTray() {
  const items = useSyncExternalStore(subscribeCompare, getCompare, getServerCompare);
  const sp = useSearchParams();
  if (!items.length) return null;
  const params = sp.get("params");
  const href = `/compare?s=${items.map((i) => i.slug).join(",")}${params ? `&params=${params}` : ""}`;
  return (
    <div className="fixed inset-x-3 bottom-20 z-30 sm:bottom-4 sm:left-1/2 sm:w-[min(640px,calc(100%-2rem))] sm:-translate-x-1/2">
      <div className="card flex items-center gap-3 p-3 shadow-lg">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-muted">Compare ({items.length}/{MAX_COMPARE})</p>
          <p className="truncate text-sm">{items.map((i) => i.name).join(" · ")}</p>
        </div>
        <button className="btn-ghost px-2 text-xs" onClick={() => setCompare([])}>Clear</button>
        <Link href={href} className={`btn-primary ${items.length < 2 ? "pointer-events-none opacity-50" : ""}`} aria-disabled={items.length < 2}>
          Compare
        </Link>
      </div>
    </div>
  );
}
