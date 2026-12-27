"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { getCompare, getServerCompare, subscribeCompare } from "./compare-store";

/** /compare with no ?s= → hydrate from the tray so the URL is shareable. */
export function CompareFromTray() {
  const items = useSyncExternalStore(subscribeCompare, getCompare, getServerCompare);
  const router = useRouter();
  useEffect(() => {
    if (items.length) router.replace(`/compare?s=${items.map((i) => i.slug).join(",")}`);
  }, [items, router]);
  return null;
}
