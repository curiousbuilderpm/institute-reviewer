"use client";

import Link from "next/link";
import { useActionState } from "react";
import { otpFlow, type OtpState } from "@/lib/actions/auth";

export function OtpLoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<OtpState, FormData>(otpFlow, { step: "phone" });

  if (state.step === "phone") {
    return (
      <form action={action} className="space-y-4" noValidate>
        <input type="hidden" name="intent" value="request" />
        <div>
          <label className="label" htmlFor="phone">Mobile number</label>
          <div className="flex">
            <span className="grid place-items-center rounded-l-xl border border-r-0 border-line bg-canvas px-3 text-sm text-muted">+91</span>
            <input id="phone" name="phone" inputMode="numeric" autoComplete="tel-national" required defaultValue={state.phone?.replace(/^\+91/, "")} placeholder="98765 43210" className="input rounded-l-none" />
          </div>
        </div>
        <fieldset>
          <legend className="label">Send code via</legend>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["whatsapp", "WhatsApp"],
              ["sms", "SMS"],
            ].map(([v, l], i) => (
              <label key={v} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-sm has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50">
                <input type="radio" name="channel" value={v} defaultChecked={i === 0} className="accent-brand-700" /> {l}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex items-start gap-2 text-sm text-muted">
          <input type="checkbox" name="consent" required className="mt-1 size-4 accent-brand-700" />
          <span>
            I agree that Shala may process my mobile number <strong>only to verify that I&apos;m a real parent</strong> and
            to secure my account. It is never shown publicly or shared with schools. See the{" "}
            <Link href="/privacy" className="text-brand-700 underline" target="_blank">privacy notice</Link>.
          </span>
        </label>
        {state.error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{state.error}</p>}
        <button className="btn-primary w-full" disabled={pending}>{pending ? "Sending…" : "Send verification code"}</button>
      </form>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="phone" value={state.phone} />
      <input type="hidden" name="next" value={next} />
      <p className="text-sm text-muted">
        We sent a 6-digit code by {state.channel === "whatsapp" ? "WhatsApp" : "SMS"} to <strong className="text-ink">{state.phone.replace(/^\+91/, "+91 ")}</strong>.
      </p>
      {state.devCode && (
        <p className="rounded-lg border border-dashed border-amber-400 bg-amber-50 p-2 text-sm text-amber-900">
          Dev mode (OTP_PROVIDER=console): your code is <strong className="font-mono tracking-widest">{state.devCode}</strong>
        </p>
      )}
      <div>
        <label className="label" htmlFor="code">Verification code</label>
        <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required autoFocus className="input text-center font-mono text-xl tracking-[0.5em]" />
      </div>
      {state.error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{state.error}</p>}
      <button name="intent" value="verify" className="btn-primary w-full" disabled={pending}>{pending ? "Verifying…" : "Verify & continue"}</button>
      <p className="text-center text-xs text-muted">
        Code valid for 10 minutes · max 5 attempts ·{" "}
        <button name="intent" value="change" formNoValidate className="text-brand-700 underline">Change number / resend</button>
      </p>
    </form>
  );
}
