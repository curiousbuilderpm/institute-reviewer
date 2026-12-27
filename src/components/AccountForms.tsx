"use client";

import { useActionState, useTransition } from "react";
import { deleteAccount, updateProfile, type FormState } from "@/lib/actions/account";
import { deleteMyReview } from "@/lib/actions/reviews";
import { CITIES } from "@/lib/constants";

export function ProfileForm({ email, city }: { email: string | null; city: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, {});
  return (
    <form action={action} className="space-y-3">
      <div>
        <label className="label" htmlFor="email">Email for review-status updates (optional)</label>
        <input id="email" name="email" type="email" defaultValue={email ?? ""} className="input" placeholder="you@example.com" />
        <p className="mt-1 text-xs text-muted">Never shown publicly. Disposable addresses are not accepted.</p>
      </div>
      <div>
        <label className="label" htmlFor="city">Your city (shown as “Verified Parent · City”)</label>
        <select id="city" name="city" defaultValue={city ?? ""} className="input">
          <option value="">Don&apos;t show</option>
          {CITIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state.message && <p className="text-sm text-brand-800">{state.message}</p>}
      <button className="btn-secondary" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
    </form>
  );
}

export function DeleteReviewButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      className="text-xs font-medium text-red-700 hover:underline disabled:opacity-50"
      disabled={pending}
      onClick={() => {
        if (confirm("Delete this review permanently? This cannot be undone.")) start(async () => { await deleteMyReview(id); });
      }}
    >
      {pending ? "Deleting…" : "Delete"}
    </button>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccount, {});
  return (
    <form action={action} className="space-y-2">
      <label className="label" htmlFor="confirm">Type DELETE to erase your account, all your reviews and saved schools</label>
      <div className="flex gap-2">
        <input id="confirm" name="confirm" className="input" autoComplete="off" placeholder="DELETE" />
        <button className="btn-danger" disabled={pending}>{pending ? "Deleting…" : "Delete"}</button>
      </div>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
