import type { Metadata } from "next";

export const metadata: Metadata = { title: "Review guidelines & right of reply" };

export default function GuidelinesPage() {
  return (
    <article className="container-page max-w-3xl space-y-4 py-8 text-[15px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc">
      <h1 className="text-3xl font-bold">Review guidelines & right of reply</h1>
      <h2>For parents</h2>
      <ul>
        <li>Share your own first-hand experience, from the last few years.</li>
        <li>Rate only the parameters you know about. Skipping is better than guessing.</li>
        <li>Don&apos;t name or describe individual teachers, staff or children.</li>
        <li>Serious allegations (safety, abuse, fraud) belong with the school management, the board or the police first. We route such reviews to senior moderators and may ask for context.</li>
        <li>One review per institution. You can edit or delete it any time.</li>
      </ul>
      <h2>How moderation works</h2>
      <ul>
        <li>Every review is checked by a person before it is published, usually within 48 hours.</li>
        <li>Automated checks remove phone numbers, emails and ID numbers, and flag allegations and offensive language for priority review.</li>
        <li>We publish negative reviews. We don&apos;t accept payment to remove or reorder reviews.</li>
      </ul>
      <h2>For schools: right of reply</h2>
      <ul>
        <li>Use “Report or respond” on any review to dispute it with evidence, or to post one public reply.</li>
        <li>We verify the sender via the institution&apos;s official email before publishing a reply.</li>
        <li>A dispute does not remove a verified review automatically. If a moderator upholds it, the review is hidden while it is re-checked, and the parent is asked to clarify.</li>
      </ul>
    </article>
  );
}
