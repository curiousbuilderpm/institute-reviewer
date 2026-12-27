"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

export const CONSENT_KEY = "shala_storage_consent";
export type StorageConsent = { essential: true; analytics: boolean; decidedAt: string };

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener("shala-consent", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("shala-consent", cb);
  };
};

export function readConsent(): StorageConsent | null {
  try {
    return JSON.parse(localStorage.getItem(CONSENT_KEY) ?? "null");
  } catch {
    return null;
  }
}

export function writeConsent(analytics: boolean) {
  const v: StorageConsent = { essential: true, analytics, decidedAt: new Date().toISOString() };
  localStorage.setItem(CONSENT_KEY, JSON.stringify(v));
  document.cookie = `${CONSENT_KEY}=${analytics ? "analytics" : "essential"}; path=/; max-age=${60 * 60 * 24 * 180}; samesite=lax`;
  window.dispatchEvent(new Event("shala-consent"));
}

/** Essential-only by default; analytics is opt-in (privacy-preserving default). */
export function CookieBanner() {
  const decided = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(CONSENT_KEY) !== null,
    () => true,
  );
  if (decided) return null;
  return (
    <div role="dialog" aria-label="Storage preferences" className="fixed inset-x-3 bottom-20 z-40 sm:bottom-4 sm:left-auto sm:right-4 sm:max-w-md">
      <div className="card p-4 shadow-lg">
        <p className="text-sm">
          We use <strong>essential storage only</strong> (your sign-in and comparison list). Optional anonymous analytics
          stay off unless you allow them. <Link href="/privacy#cookies" className="text-brand-700 underline">Details</Link>
        </p>
        <div className="mt-3 flex gap-2">
          <button className="btn-primary flex-1" onClick={() => writeConsent(false)}>Essential only</button>
          <button className="btn-secondary flex-1" onClick={() => writeConsent(true)}>Allow analytics</button>
        </div>
      </div>
    </div>
  );
}
