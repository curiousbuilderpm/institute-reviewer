import type { Metadata } from "next";
import { StorageSettings } from "@/components/StorageSettings";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <article className="container-page max-w-3xl space-y-5 py-8 text-[15px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc">
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <strong>Draft for legal review.</strong> This notice is written to follow the principles of India&apos;s Digital
        Personal Data Protection Act, 2023 and the DPDP Rules. It has not been reviewed by a lawyer and must be before
        public launch.
      </div>
      <h1 className="text-3xl font-bold">Privacy notice</h1>
      <p className="text-muted">Version 2026-12-v1</p>

      <h2>What we collect and why (purpose limitation)</h2>
      <ul>
        <li><strong>Mobile number</strong> — only to verify you are a real person and secure your account. Never shown publicly, never shared with schools, never used for marketing.</li>
        <li><strong>Email (optional)</strong> — only to tell you when your review is published or needs changes.</li>
        <li><strong>Your reviews</strong> — published anonymously as “Verified Parent · Stage · City” after moderation.</li>
        <li><strong>City (optional)</strong> — shown next to your reviews if you choose.</li>
        <li><strong>Security logs</strong> — hashed network identifiers for rate-limiting and abuse prevention, deleted after 24 hours.</li>
      </ul>

      <h2>Consent</h2>
      <p>We ask for consent separately for each purpose (phone verification, email notifications, review publication) and keep a dated record you can see in <a className="text-brand-700 underline" href="/me#privacy">My account</a>. You can withdraw consent at any time; withdrawal does not affect processing already done.</p>

      <h2>Your rights</h2>
      <ul>
        <li><strong>Access</strong> — download everything we hold about you from My account.</li>
        <li><strong>Correction</strong> — edit your profile and reviews at any time.</li>
        <li><strong>Erasure</strong> — delete individual reviews, or your whole account, instantly from My account.</li>
        <li><strong>Grievance redressal</strong> — contact our Grievance Officer at grievance@shala.example (placeholder) — we respond within 7 days.</li>
        <li><strong>Nomination</strong> — you may nominate someone to exercise these rights on your behalf.</li>
      </ul>

      <h2>Children&apos;s data</h2>
      <p>Shala is for parents and guardians aged 18+. We do not knowingly collect data about children; reviews must not name or identify a child, and our checks remove such details.</p>

      <h2>Retention</h2>
      <p>Account data is kept while your account is active. One-time codes expire in 10 minutes. On deletion we erase your account and reviews immediately and keep only a record that a deletion request was completed.</p>

      <h2 id="cookies">Cookies & local storage</h2>
      <p>We use essential storage only, unless you opt in to anonymous analytics.</p>
      <StorageSettings />
    </article>
  );
}
