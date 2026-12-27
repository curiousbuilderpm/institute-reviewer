import Link from "next/link";
import { ageRangeLabel, cityName } from "@/lib/constants";
import type { CardSnippet, ListedInstitution } from "@/lib/queries";
import { CompareToggle } from "./CompareToggle";
import { SaveButton } from "./SaveButton";
import { TopicSnippetsBox } from "./TopicSnippets";
import { MetaLine, ParamBar, ScorePill, Stars, TypeBadge, VerificationBadge, fee, feeNote } from "./ui";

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
  return (
    <article className="card flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            <TypeBadge type={inst.type} />
            <VerificationBadge status={inst.verificationStatus} />
          </div>
          <h3 className="text-base leading-snug font-semibold sm:text-lg">
            <Link href={`/schools/${inst.slug}`} className="hover:text-brand-700">
              {inst.name}
            </Link>
          </h3>
          <MetaLine items={[`${inst.locality}, ${cityName(inst.city)}`, inst.boards.join(" / "), inst.gradesLabel, ageRangeLabel(inst.ageMinYears, inst.ageMaxYears)]} />
        </div>
        <SaveButton institutionId={inst.id} initial={!!saved} />
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {selectedParams.length > 0 && !(selectedParams.length === 1 && selectedParams[0] === "overall") ? (
          <span className="flex items-center gap-2 text-sm">
            <ScorePill score={inst.match.score} label="match" />
            <span className="text-muted">on {selectedParams.length} selected</span>
          </span>
        ) : null}
        {overall ? (
          <span className="flex items-center gap-1.5 text-sm">
            <Stars value={overall.avg} />
            <strong>{overall.avg.toFixed(1)}</strong>
            <span className="text-muted">({inst.agg.reviewCount} reviews)</span>
          </span>
        ) : (
          <span className="text-sm text-muted">No approved reviews yet</span>
        )}
        {inst.agg.recommendPct !== null && (
          <span className="text-sm text-muted">{inst.agg.recommendPct}% recommend</span>
        )}
      </div>

      {showParams.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {showParams.map((k) => (
            <ParamBar key={k} paramKey={k} agg={inst.agg.params[k]} note={feeNote(k, inst.feeBand)} highlight />
          ))}
        </div>
      )}

      {topic && <TopicSnippetsBox topicKey={topic.key} snippets={topic.snippets} slug={inst.slug} />}

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3 text-sm">
        <span className="text-muted">{fee(inst.feeBand)}</span>
        <CompareToggle slug={inst.slug} name={inst.name} />
      </div>
    </article>
  );
}
