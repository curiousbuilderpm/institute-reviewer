"use client";

import { useSyncExternalStore } from "react";
import { CONSENT_KEY, writeConsent } from "./CookieBanner";

const sub = (cb: () => void) => {
  window.addEventListener("shala-consent", cb);
  return () => window.removeEventListener("shala-consent", cb);
};

export function StorageSettings() {
  const raw = useSyncExternalStore(sub, () => localStorage.getItem(CONSENT_KEY), () => null);
  const analytics = raw ? JSON.parse(raw).analytics === true : false;
  return (
    <div className="card space-y-3 p-4">
      <label className="flex items-center justify-between gap-3 text-sm">
        <span><strong>Essential</strong> — sign-in session, comparison tray, review draft. Always on.</span>
        <input type="checkbox" checked disabled className="size-4" />
      </label>
      <label className="flex items-center justify-between gap-3 text-sm">
        <span><strong>Anonymous analytics</strong> — aggregate page views to improve the product. Off by default.</span>
        <input type="checkbox" className="size-4 accent-brand-700" checked={analytics} onChange={(e) => writeConsent(e.target.checked)} />
      </label>
      <button
        className="btn-secondary"
        onClick={() => {
          localStorage.removeItem("shala_compare");
          localStorage.removeItem("shala_review_draft");
          writeConsent(false);
        }}
      >
        Clear local data on this device
      </button>
    </div>
  );
}
