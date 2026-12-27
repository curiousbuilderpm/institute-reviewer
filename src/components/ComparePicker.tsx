"use client";

import { useRouter } from "next/navigation";
import { MAX_COMPARE, cityName } from "@/lib/constants";
import { setCompare } from "./compare-store";

type Opt = { slug: string; name: string; city: string; locality: string };

export function ComparePicker({ options, current, params }: { options: Opt[]; current: Opt[]; params: string }) {
  const router = useRouter();
  const go = (list: Opt[]) => {
    setCompare(list.map((o) => ({ slug: o.slug, name: o.name })));
    router.push(list.length ? `/compare?s=${list.map((o) => o.slug).join(",")}${params ? `&params=${params}` : ""}` : "/compare");
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {current.map((c) => (
        <span key={c.slug} className="chip-off">
          {c.name}
          <button aria-label={`Remove ${c.name}`} className="text-muted hover:text-red-600" onClick={() => go(current.filter((x) => x.slug !== c.slug))}>✕</button>
        </span>
      ))}
      {current.length < MAX_COMPARE && (
        <select
          className="input w-auto py-1.5 text-sm"
          value=""
          aria-label="Add an institution to compare"
          onChange={(e) => {
            const o = options.find((x) => x.slug === e.target.value);
            if (o) go([...current, o]);
          }}
        >
          <option value="">+ Add nursery / school</option>
          {options
            .filter((o) => !current.some((c) => c.slug === o.slug))
            .map((o) => (
              <option key={o.slug} value={o.slug}>
                {o.name} — {o.locality}, {cityName(o.city)}
              </option>
            ))}
        </select>
      )}
    </div>
  );
}
