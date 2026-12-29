import type { Institution } from "@/db/schema";
import { ageRangeLabel, cityName, feeBandLabel } from "@/lib/constants";
import { StatusBadge, type Tone } from "./ui";

const LISTING: Record<string, { label: string; tone: Tone; meaning: string }> = {
  claimed: { label: "Claimed", tone: "positive", meaning: "The institution verified ownership and keeps these details up to date." },
  verified: { label: "Verified listing", tone: "info", meaning: "Shala checked these details against public records." },
  unverified: { label: "Unverified", tone: "neutral", meaning: "Added from parent submissions; details not yet checked." },
};

/**
 * FB-002: the first thing under the institution's name. Short facts only, two
 * columns, so it fits in about one phone screen. Missing fields are omitted.
 */
export function AtAGlance({ inst }: { inst: Institution }) {
  const years = inst.establishedYear ? new Date().getFullYear() - inst.establishedYear : null;
  const ages = ageRangeLabel(inst.ageMinYears, inst.ageMaxYears);
  const listing = LISTING[inst.verificationStatus] ?? LISTING.unverified;
  const facts: [string, React.ReactNode][] = [
    ["Established", inst.establishedYear ? `${inst.establishedYear}${years && years > 0 ? ` (${years} yrs)` : ""}` : null],
    ["Ages admitted", ages ? `${ages.replace(/^Ages /, "")} years` : null],
    ["Grades", inst.gradesLabel],
    [inst.boards.length > 1 ? "Boards" : "Board / curriculum", inst.boards.join(" / ") || null],
    ["Annual fee", feeBandLabel(inst.feeBand)],
    [
      "Listing",
      <span key="l" title={listing.meaning}>
        <StatusBadge tone={listing.tone}>{listing.label}</StatusBadge>
        <span className="mt-1 block text-xs font-normal text-muted">{listing.meaning}</span>
      </span>,
    ],
  ];
  const hasMap = inst.lat !== null && inst.lng !== null;

  return (
    <section className="card mt-4 p-4 sm:p-5" aria-labelledby="glance-h">
      <h2 id="glance-h" className="text-sm font-semibold tracking-wide text-muted uppercase">At a glance</h2>
      {inst.description && <p className="mt-2 line-clamp-2 text-[15px]">{inst.description}</p>}
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
        {facts
          .filter(([, v]) => v !== null && v !== "")
          .map(([k, v]) => (
            <div key={k} className={k === "Listing" ? "col-span-2 sm:col-span-1" : ""}>
              <dt className="text-xs text-muted">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        <div className="col-span-2 sm:col-span-3">
          <dt className="text-xs text-muted">Location</dt>
          <dd className="font-medium">
            {inst.locality}, {cityName(inst.city)} {inst.pincode}
            {hasMap && (
              <>
                {" · "}
                <a
                  className="text-brand-700 hover:underline"
                  href={`https://www.openstreetmap.org/?mlat=${inst.lat}&mlon=${inst.lng}#map=16/${inst.lat}/${inst.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View on map
                </a>
              </>
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}
