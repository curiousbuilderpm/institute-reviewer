"use client";

import { MAX_COMPARE } from "@/lib/constants";

/** Comparison tray lives in localStorage (essential storage) so it works signed-out. */
const KEY = "shala_compare";
export type CompareItem = { slug: string; name: string };
const EMPTY: CompareItem[] = [];
let cache: { raw: string | null; items: CompareItem[] } = { raw: null, items: EMPTY };

export function getCompare(): CompareItem[] {
  if (typeof window === "undefined") return EMPTY;
  const raw = localStorage.getItem(KEY);
  if (raw !== cache.raw) {
    try {
      cache = { raw, items: raw ? (JSON.parse(raw) as CompareItem[]).slice(0, MAX_COMPARE) : EMPTY };
    } catch {
      cache = { raw, items: EMPTY };
    }
  }
  return cache.items;
}
export const getServerCompare = () => EMPTY;

export function setCompare(items: CompareItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items.slice(0, MAX_COMPARE)));
  window.dispatchEvent(new Event("shala-compare"));
}

export function subscribeCompare(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener("shala-compare", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("shala-compare", cb);
  };
}
