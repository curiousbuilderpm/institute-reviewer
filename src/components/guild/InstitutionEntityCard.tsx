import Link from "next/link";
import { Stars, TypeBadge, VerificationBadge } from "@/components/ui";
import { cityName, MIN_RESPONSES_TO_SHOW } from "@/lib/constants";
import type { InstitutionMini } from "@/lib/guild/queries";

/**
 * Entity card that connects a Guild post back to the Ratings & Reviews page.
 * Works for any institution type (nursery, school, and later coaching_institute / college).
 */
export function InstitutionEntityCard({ inst, compact = false }: { inst: InstitutionMini; compact?: boolean }) {
  const rated = inst.rating !== null && inst.reviewCount >= MIN_RESPONSES_TO_SHOW;
  return (
    <div className="@container">
      <div
        className={`border-line bg-canvas/60 flex flex-wrap items-center gap-3 rounded-xl border @md:flex-nowrap ${compact ? "p-2.5" : "p-3"}`}
      >
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-lg shadow-sm">
          🏫
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            <Link href={`/schools/${inst.slug}`} className="hover:text-brand-700 hover:underline">
              {inst.name}
            </Link>
          </p>
          <p className="text-muted flex flex-wrap items-center gap-1.5 text-xs">
            {!compact && <TypeBadge type={inst.type} />}
            {!compact && <VerificationBadge status={inst.verificationStatus} />}
            <span>
              {inst.locality}, {cityName(inst.city)}
            </span>
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs">
            {rated ? (
              <>
                <Stars value={inst.rating!} />
                <strong>{inst.rating!.toFixed(1)}</strong>
                <span className="text-muted">({inst.reviewCount} parent reviews)</span>
              </>
            ) : (
              <span className="text-muted">Not enough ratings yet</span>
            )}
          </p>
        </div>
        <Link href={`/schools/${inst.slug}`} className="btn-secondary w-full shrink-0 px-3 py-1.5 text-xs @md:w-auto">
          Ratings & reviews →
        </Link>
      </div>
    </div>
  );
}
