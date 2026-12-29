import Link from "next/link";
import { ageRangeLabel, cityName } from "@/lib/constants";
import type { CardSnippet, ListedInstitution } from "@/lib/queries";
import { CompareToggle } from "./CompareToggle";
import { SaveButton } from "./SaveButton";
import { TopicSnippetsBox } from "./TopicSnippets";
import { InstitutionCover, MetaLine, ParamBar, ScorePill, Stars, TypeBadge, VerificationBadge, fee, feeNote } from "./ui";

/**
 * Directory card (Airbnb pattern): a cover slot with the shortlist heart on it,
 * then the facts a parent scans first. Scores use the semantic tones from ui.tsx.
 */
export function InstitutionCard({
  inst,
  selectedParams,
  saved,
  topic,
}: {
  inst: ListedInstitution;
  selectedParams: string[];
  saved?: boolean;
  /** FB-004: snippets about the first selected category. */
  topic?: { key: string; snippets: CardSnippet[] };
}) {
  const overall = inst.agg.params.overall;
  const showParams = selectedParams.filter((p) => p !== "overall").slice(0, 4);
  const ranked = selectedParams.length > 0 && !(selectedParams.length === 1 && selectedParams[0] === "overall");
  const href = `/schools/${inst.slug}`;
  return (
    <article className="card card-hover flex flex-col overflow-hidden">
      <InstitutionCover slug={inst.slug} name={inst.name} type={inst.type}>
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0" />
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          <TypeBadge type={inst.type} />
          <VerificationBadge status={inst.verificationStatus} />
        </div>
        <div className="absolute top-2 right-2">
          <SaveButton institutionId={inst.id} initial={!!saved} variant="overlay" />
        </div>
        {ranked && (
          <div className="absolute right-2.5 bottom-2.5">
            <ScorePill score={inst.match.score} label="match" />
          </div>
        )}
      </InstitutionCover>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <h3 className="text-base leading-snug font-semibold sm:text-lg">
            <Link href={href} className="hover:text-brand-700">
              {inst.name}
            </Link>
          </h3>
          <MetaLine
            items={[
              `${inst.locality}, ${cityName(inst.city)}`,
              inst.boards.join(" / "),
              inst.gradesLabel,
              ageRangeLabel(inst.ageMinYears, inst.ageMaxYears),
            ]}
          />
        </div>

        <MetaLine
          className="text-sm"
          items={[
            overall ? (
              <span className="flex items-center gap-1.5">
                <Stars value={overall.avg} />
                <strong className="tabular-nums">{overall.avg.toFixed(1)}</strong>
                <span className="text-muted">({inst.agg.reviewCount} reviews)</span>
              </span>
            ) : (
              <span className="text-muted">No approved reviews yet</span>
            ),
            inst.agg.recommendPct !== null && <span className="text-muted">{inst.agg.recommendPct}% recommend</span>,
            ranked && <span className="text-muted">match on {selectedParams.length} selected</span>,
          ]}
        />

        {showParams.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {showParams.map((k) => (
              <ParamBar key={k} paramKey={k} agg={inst.agg.params[k]} note={feeNote(k, inst.feeBand)} highlight />
            ))}
          </div>
        )}

        {topic && <TopicSnippetsBox topicKey={topic.key} snippets={topic.snippets} slug={inst.slug} />}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3 text-sm">
          <span className="font-semibold">
            {fee(inst.feeBand)}
          </span>
          <CompareToggle slug={inst.slug} name={inst.name} />
        </div>
      </div>
    </article>
  );
}
