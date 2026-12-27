import type { Metadata } from "next";
import { ReviewWizard } from "@/components/ReviewWizard";
import { getCurrentUser } from "@/lib/auth/session";
import { institutionOptions } from "@/lib/queries";
import { firstParam } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Write a review", robots: { index: false } };

export default async function NewReviewPage({ searchParams }: PageProps<"/reviews/new">) {
  const preset = firstParam((await searchParams).institution);
  const [user, options] = await Promise.all([getCurrentUser(), institutionOptions()]);
  return (
    <div className="container-page max-w-3xl py-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Write a parent review</h1>
      <p className="mt-1 mb-5 text-sm text-muted">
        About 3 minutes. Only an overall rating, your child&apos;s stage and a short summary are required — you choose
        which detailed parameters to rate.
        {user ? " You're verified ✓" : " You'll verify your phone before submitting."}
      </p>
      <ReviewWizard options={options} presetSlug={preset} signedIn={!!user} userCity={user?.city} />
    </div>
  );
}
