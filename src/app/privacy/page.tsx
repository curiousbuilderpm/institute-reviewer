import type { Metadata } from "next";
import { StorageSettings } from "@/components/StorageSettings";
import { POLICY_VERSION } from "@/lib/constants";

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
      <p className="text-muted">Version {POLICY_VERSION}</p>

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

      <h2 id="shiksha-guild">Shiksha Guild</h2>
      <ul>
        <li><strong>Open access</strong> — you can browse, post, comment, react and join clubs without signing up. Everything you post on the Guild, and your Guild profile, is <strong>public</strong>.</li>
        <li><strong>Guest identity</strong> — if you post without signing in, we set one essential cookie (<code>shala_guild</code>) so you can edit and see your own posts. We store only a one-way hash of it. It is set when you first post or react, never when you only browse.</li>
        <li><strong>Labels are self-declared</strong> — “Teacher”, “Parent”, “Student”, “Staff” and “Institute” are chosen by the poster and not verified.</li>
        <li><strong>Contact details</strong> — phone numbers and emails typed into posts, comments or profiles are removed automatically. Job and tuition listings have a separate contact field that is shown as written.</li>
        <li><strong>Signed-in members</strong> — your Guild profile is linked to your account, included in your data download, and deleted with your account.</li>
      </ul>

      <h2 id="maps">Maps</h2>
      <p>The directory&apos;s <strong>Map view</strong> loads map images from OpenStreetMap&apos;s tile servers. This happens only when you open Map view. Their servers receive your browser&apos;s standard request: your IP address, browser type, the map area shown and our site&apos;s address (not the page you were on). We send them nothing else about you. See the <a className="text-brand-700 underline" href="https://osmfoundation.org/wiki/Privacy_Policy" target="_blank" rel="noopener noreferrer">OpenStreetMap Foundation privacy policy</a>. List view makes no such request.</p>

      <h2>Children&apos;s data</h2>
      <p>Reviews are written by parents and guardians aged 18+ and must not name or identify a child; our checks remove such details. Shiksha Guild is open to students too: students should share achievements, not personal details, and should not post photos of other children without consent. Posts that expose a child are removed when reported.</p>

      <h2>Retention</h2>
      <p>Account data is kept while your account is active. One-time codes expire in 10 minutes. On deletion we erase your account and reviews immediately and keep only a record that a deletion request was completed.</p>

      <h2 id="cookies">Cookies & local storage</h2>
      <p>We use essential storage only, unless you opt in to anonymous analytics.</p>
      <StorageSettings />
    </article>
  );
}
