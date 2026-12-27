"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateGuildProfile } from "@/lib/actions/guild";
import { CITIES } from "@/lib/constants";
import { GUILD_LIMITS, GUILD_PATH, GUILD_PERSONAS } from "@/lib/guild/constants";
import type { InstitutionOption } from "./Composer";

type Initial = {
  displayName: string;
  personaTag: string | null;
  headline: string | null;
  city: string | null;
  institutionId: string | null;
  bridgeNotes: string | null;
};

export function ProfileForm({ initial, institutions }: { initial: Initial | null; institutions: InstitutionOption[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string; id?: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="card space-y-4 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const s = (k: string) => String(fd.get(k) ?? "");
        start(async () => {
          const res = await updateGuildProfile({
            displayName: s("displayName"),
            personaTag: s("personaTag"),
            headline: s("headline"),
            city: s("city"),
            institutionId: s("institutionId"),
            bridgeNotes: s("bridgeNotes"),
          });
          setMsg(res.ok ? { ok: true, text: res.message ?? "Saved.", id: res.id } : { ok: false, text: res.error });
          if (res.ok) router.refresh();
        });
      }}
    >
      <div className="grid gap-3 @lg:grid-cols-2">
        <label className="block">
          <span className="label">Display name</span>
          <input
            name="displayName"
            className="input"
            required
            minLength={2}
            maxLength={GUILD_LIMITS.displayName}
            defaultValue={initial?.displayName ?? ""}
          />
        </label>
        <label className="block">
          <span className="label">
            I am a… <span className="text-muted font-normal">(optional)</span>
          </span>
          <select name="personaTag" className="input" defaultValue={initial?.personaTag ?? ""}>
            <option value="">Prefer not to say</option>
            {GUILD_PERSONAS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block">
        <span className="label">
          Headline <span className="text-muted font-normal">(optional)</span>
        </span>
        <input
          name="headline"
          className="input"
          maxLength={GUILD_LIMITS.headline}
          defaultValue={initial?.headline ?? ""}
          placeholder="e.g. Maths teacher, 8 yrs · CBSE · Pune"
        />
      </label>
      <div className="grid gap-3 @lg:grid-cols-2">
        <label className="block">
          <span className="label">
            City <span className="text-muted font-normal">(optional)</span>
          </span>
          <select name="city" className="input" defaultValue={initial?.city ?? ""}>
            <option value="">Not shown</option>
            {CITIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">
            School / institute <span className="text-muted font-normal">(optional)</span>
          </span>
          <select name="institutionId" className="input" defaultValue={initial?.institutionId ?? ""}>
            <option value="">Not shown</option>
            {institutions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name} · {i.locality}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block">
        <span className="label">
          Future LinkedIn Bridge <span className="text-muted font-normal">(optional)</span>
        </span>
        <textarea
          name="bridgeNotes"
          className="input min-h-28"
          maxLength={GUILD_LIMITS.bridgeNotes}
          defaultValue={initial?.bridgeNotes ?? ""}
          placeholder="Projects, awards, skills and goals. Students: share achievements, not personal details like your phone, address or school roll number."
        />
        <span className="text-muted mt-1 block text-xs">
          Shown on your public Guild profile. Later, you’ll be able to carry it to a professional network.
        </span>
      </label>
      {msg && (
        <p
          role={msg.ok ? "status" : "alert"}
          className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-brand-50 text-brand-800" : "bg-red-50 text-red-800"}`}
        >
          {msg.text}{" "}
          {msg.ok && msg.id && (
            <Link href={`${GUILD_PATH}/people/${msg.id}`} className="font-semibold underline">
              View profile
            </Link>
          )}
        </p>
      )}
      <div className="flex justify-end">
        <button type="submit" disabled={pending} className="btn-primary px-6">
          {pending ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}
