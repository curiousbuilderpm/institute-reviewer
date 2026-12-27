import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DirectoryView } from "@/components/DirectoryView";
import { ResultsSkeleton } from "@/components/ui";
import { flattenSearchParams, directoryQuerySchema } from "@/lib/validation";
import { cityName } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: PageProps<"/schools">): Promise<Metadata> {
  const q = directoryQuerySchema.parse(flattenSearchParams(await searchParams));
  const what = q.type === "nursery" ? "Nurseries & preschools" : q.type === "school" ? "Schools" : "Nurseries & schools";
  const where = q.city ? ` in ${cityName(q.city)}` : " in India";
  return {
    title: `${q.board ? q.board + " " : ""}${what}${where} — parent reviews`,
    alternates: { canonical: q.city ? `/city/${q.city}` : "/schools" },
  };
}

export default async function SchoolsPage({ searchParams }: PageProps<"/schools">) {
  const q = directoryQuerySchema.parse(flattenSearchParams(await searchParams));
  return (
    <div className="container-page py-6">
      <nav className="mb-2 text-sm text-muted"><Link href="/">Home</Link> / Explore</nav>
      <Suspense fallback={<ResultsSkeleton />}>
        <DirectoryView q={q} />
      </Suspense>
    </div>
  );
}
