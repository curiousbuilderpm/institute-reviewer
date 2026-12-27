import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DirectoryView } from "@/components/DirectoryView";
import { ResultsSkeleton } from "@/components/ui";
import { Breadcrumbs } from "@/components/ui";
import { CITIES } from "@/lib/constants";
import { directoryQuerySchema, flattenSearchParams } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** SEO landing page per city: /city/bengaluru — canonical for the city-filtered directory. */
export async function generateMetadata({ params }: PageProps<"/city/[city]">): Promise<Metadata> {
  const { city } = await params;
  const c = CITIES.find((x) => x.slug === city);
  if (!c) return {};
  return {
    title: `Best nurseries & schools in ${c.name} — verified parent reviews`,
    description: `Compare nurseries, preschools and CBSE/ICSE/IB/IGCSE/State Board schools in ${c.name} on fees, safety, transport, teachers and inclusion. Reviews from phone-verified parents.`,
    alternates: { canonical: `/city/${c.slug}` },
  };
}

export default async function CityPage({ params, searchParams }: PageProps<"/city/[city]">) {
  const { city } = await params;
  const c = CITIES.find((x) => x.slug === city);
  if (!c) notFound();
  const q = directoryQuerySchema.parse({ ...flattenSearchParams(await searchParams), city: c.slug });
  return (
    <div className="container-page py-6">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/schools", label: "Explore" }, { label: c.name }]} />
      <Suspense fallback={<ResultsSkeleton />}>
        <DirectoryView q={q} basePath={`/city/${c.slug}`} heading={`Nurseries & schools in ${c.name}`} />
      </Suspense>
    </div>
  );
}
