"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createGuildPost } from "@/lib/actions/guild";
import { CITIES } from "@/lib/constants";
import {
  CELEBRATION_KINDS,
  EMPLOYMENT_TYPES,
  GUILD_CLUBS,
  GUILD_LIMITS,
  GUILD_PERSONAS,
  GUILD_POST_TYPES,
  TUITION_MODES,
  TUITION_OFFERING,
  type GuildPostType,
} from "@/lib/guild/constants";
import { Avatar } from "./Avatar";

export type InstitutionOption = { id: string; name: string; city: string; locality: string };

type Props = {
  viewer: {
    id: string;
    name: string;
    persona: string | null;
    city: string | null;
    institutionId: string | null;
  } | null;
  institutions: InstitutionOption[];
  /** Pre-selects a type (Jobs board → job) or club (club page). */
  defaultType?: GuildPostType;
  defaultClub?: string;
  /** Restricts the type picker on focused sub-views. */
  allowedTypes?: GuildPostType[];
  startOpen?: boolean;
};

const PROMPTS: Record<GuildPostType, { title: string; body: string }> = {
  job: {
    title: "e.g. Hiring: Primary Maths Teacher (CBSE)",
    body: "What the role involves, who you're looking for, and how to apply.",
  },
  tuition: {
    title: "e.g. Class 10 Science tuition in Indiranagar",
    body: "Subjects, schedule, batch size, and what students can expect.",
  },
  institute_ad: {
    title: "e.g. Admissions open 2027–28: open house on 18 Jan",
    body: "What you're announcing, for whom, and what parents should do next.",
  },
  celebration: {
    title: "e.g. Our team won the city science olympiad!",
    body: "Share the moment. Please avoid children's full names and photos without consent.",
  },
  club_update: {
    title: "e.g. Book Club pick for January",
    body: "What's happening in the club and how others can join in.",
  },
  discussion: {
    title: "e.g. How do you handle screen time for Class 3?",
    body: "Ask a question or start a conversation.",
  },
};

const ERROR_ID = "composer-error";

/** LinkedIn-style composer: a one-line prompt that expands into a typed form. */
export function Composer({
  viewer,
  institutions,
  defaultType = "discussion",
  defaultClub,
  allowedTypes,
  startOpen = false,
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(startOpen);
  const [type, setType] = useState<GuildPostType>(defaultType);
  const [error, setError] = useState<{ msg: string; field?: string } | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const types = GUILD_POST_TYPES.filter((t) => !allowedTypes || allowedTypes.includes(t.key));

  function submit(form: HTMLFormElement) {
    const fd = new FormData(form);
    const s = (k: string) => String(fd.get(k) ?? "");
    const meta: Record<string, string> = {};
    for (const [k, v] of fd.entries()) if (k.startsWith("m_") && typeof v === "string") meta[k.slice(2)] = v;
    setError(null);
    setDone(null);
    start(async () => {
      const res = await createGuildPost({
        postType: type,
        title: s("title"),
        body: s("body"),
        displayName: s("displayName"),
        roleTag: s("roleTag"),
        institutionId: s("institutionId"),
        clubSlug: s("clubSlug"),
        city: s("city"),
        tags: s("tags"),
        linkUrl: s("linkUrl"),
        metadata: meta,
      });
      if (!res.ok) {
        setError({ msg: res.error, field: res.field });
        const el = res.field
          ? form.querySelector<HTMLElement>(`[name="${res.field.replace("metadata.", "m_")}"]`)
          : null;
        el?.focus();
        return;
      }
      form.reset();
      setOpen(false);
      setDone(res.message ?? "Posted.");
      router.refresh();
    });
  }

  const invalid = (name: string) =>
    error?.field && error.field.replace("metadata.", "m_") === name
      ? { "aria-invalid": true, "aria-describedby": ERROR_ID }
      : {};

  if (!open)
    return (
      <div className="card p-4">
        <div className="flex items-center gap-3">
          {viewer ? (
            <Avatar name={viewer.name} seed={viewer.id} persona={viewer.persona} />
          ) : (
            <Avatar name="You" seed="guest" />
          )}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="border-line text-muted hover:bg-canvas flex-1 rounded-full border px-4 py-3 text-left text-sm font-medium"
          >
            Start a post: a job, tuition, celebration or question…
          </button>
        </div>
        <div className="mt-3 flex flex-wrap justify-around gap-1 text-sm">
          {types.slice(0, 4).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setType(t.key);
                setOpen(true);
              }}
              className="text-muted hover:bg-canvas flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium"
            >
              <span aria-hidden>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
        {done && (
          <p role="status" className="bg-brand-50 text-brand-800 mt-3 rounded-lg px-3 py-2 text-sm">
            {done}
          </p>
        )}
      </div>
    );

  const p = PROMPTS[type];
  return (
    <form
      className="card space-y-4 p-4"
      aria-label="Create a post"
      onSubmit={(e) => {
        e.preventDefault();
        submit(e.currentTarget);
      }}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Create a post</h2>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="btn-ghost px-2 py-1 text-sm"
          aria-label="Close composer"
        >
          ✕
        </button>
      </div>

      <fieldset>
        <legend className="label">What are you posting?</legend>
        <div className="flex flex-wrap gap-2">
          {types.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={type === t.key}
              onClick={() => setType(t.key)}
              className={type === t.key ? "chip-on" : "chip-off"}
            >
              <span aria-hidden>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3 @lg:grid-cols-[minmax(0,1fr)_160px]">
        <label className="block">
          <span className="label">Post as</span>
          <input
            name="displayName"
            className="input"
            required
            minLength={2}
            maxLength={GUILD_LIMITS.displayName}
            defaultValue={viewer?.name ?? ""}
            placeholder="Your name or your institute's name"
            {...invalid("displayName")}
          />
        </label>
        <label className="block">
          <span className="label">
            I am a… <span className="text-muted font-normal">(optional)</span>
          </span>
          <select name="roleTag" className="input" defaultValue={viewer?.persona ?? ""}>
            <option value="">Prefer not to say</option>
            {GUILD_PERSONAS.map((x) => (
              <option key={x.key} value={x.key}>
                {x.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="label">Title</span>
        <input
          name="title"
          className="input"
          required
          minLength={3}
          maxLength={GUILD_LIMITS.title}
          placeholder={p.title}
          {...invalid("title")}
        />
      </label>
      <label className="block">
        <span className="label">Details</span>
        <textarea
          name="body"
          className="input min-h-28"
          required
          maxLength={GUILD_LIMITS.body}
          placeholder={p.body}
          {...invalid("body")}
        />
      </label>

      <TypeFields type={type} invalid={invalid} />

      <div className="grid gap-3 @lg:grid-cols-2">
        <label className="block">
          <span className="label">
            School / institute{" "}
            {type === "institute_ad" ? "" : <span className="text-muted font-normal">(optional)</span>}
          </span>
          <select
            name="institutionId"
            className="input"
            defaultValue={type === "institute_ad" ? (viewer?.institutionId ?? "") : ""}
            required={type === "institute_ad"}
            {...invalid("institutionId")}
          >
            <option value="">None</option>
            {institutions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name} · {i.locality}
              </option>
            ))}
          </select>
          <span className="text-muted mt-1 block text-xs">Links your post to its ratings & reviews page.</span>
        </label>
        <label className="block">
          <span className="label">
            Club {type === "club_update" ? "" : <span className="text-muted font-normal">(optional)</span>}
          </span>
          <select
            name="clubSlug"
            className="input"
            defaultValue={defaultClub ?? ""}
            required={type === "club_update"}
            {...invalid("clubSlug")}
          >
            <option value="">None</option>
            {GUILD_CLUBS.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.icon} {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">
            City <span className="text-muted font-normal">(optional)</span>
          </span>
          <select name="city" className="input" defaultValue={viewer?.city ?? ""}>
            <option value="">Any / online</option>
            {CITIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">
            Tags <span className="text-muted font-normal">(up to 5, comma-separated)</span>
          </span>
          <input name="tags" className="input" placeholder="maths, cbse, class-10" maxLength={200} />
        </label>
      </div>

      <label className="block">
        <span className="label">
          Link <span className="text-muted font-normal">(optional: form, video, article)</span>
        </span>
        <input
          name="linkUrl"
          type="url"
          inputMode="url"
          className="input"
          placeholder="https://"
          maxLength={500}
          {...invalid("linkUrl")}
        />
        <span className="text-muted mt-1 block text-xs">
          Photo and video upload is coming later. For now, link to where the media lives.
        </span>
      </label>

      {error && (
        <p id={ERROR_ID} role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {error.msg}
        </p>
      )}

      <div className="border-line flex flex-col-reverse gap-3 border-t pt-3 @lg:flex-row @lg:items-center @lg:justify-between">
        <p className="text-muted text-xs">
          Public. Phone numbers and emails in the text are removed automatically; use the contact field on listings.
        </p>
        <button type="submit" className="btn-primary px-6" disabled={pending}>
          {pending ? "Posting…" : "Post"}
        </button>
      </div>
    </form>
  );
}

type Invalid = (name: string) => object;

function Select({
  name,
  label,
  options,
  invalid,
}: {
  name: string;
  label: string;
  options: readonly { key: string; label: string }[];
  invalid: Invalid;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <select name={name} className="input" {...invalid(name)}>
        {options.map((o) => (
          <option key={o.key} value={o.key}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Text({
  name,
  label,
  placeholder,
  required,
  max = 80,
  invalid,
  type = "text",
}: {
  name: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  max?: number;
  invalid: Invalid;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="label">
        {label} {!required && <span className="text-muted font-normal">(optional)</span>}
      </span>
      <input
        name={name}
        type={type}
        className="input"
        placeholder={placeholder}
        required={required}
        maxLength={max}
        {...invalid(name)}
      />
    </label>
  );
}

/** Fields that only make sense for one post type, sent as `metadata`. */
function TypeFields({ type, invalid }: { type: GuildPostType; invalid: Invalid }) {
  const contact = (
    <Text
      name="m_contact"
      label="How to apply / contact"
      placeholder="e.g. careers@school.example or 'DM via school office'"
      max={120}
      invalid={invalid}
    />
  );
  if (type === "job")
    return (
      <div className="bg-canvas/70 grid gap-3 rounded-xl p-3 @lg:grid-cols-2">
        <Text name="m_role" label="Role" placeholder="Primary Maths Teacher" required invalid={invalid} />
        <Select name="m_employment" label="Employment type" options={EMPLOYMENT_TYPES} invalid={invalid} />
        <Text name="m_subjects" label="Subjects" placeholder="Maths, Science" invalid={invalid} />
        <Text
          name="m_experience"
          label="Experience"
          placeholder="2+ years, B.Ed preferred"
          max={60}
          invalid={invalid}
        />
        <Text name="m_salary" label="Salary" placeholder="₹35,000–45,000 / month" max={60} invalid={invalid} />
        {contact}
      </div>
    );
  if (type === "tuition")
    return (
      <div className="bg-canvas/70 grid gap-3 rounded-xl p-3 @lg:grid-cols-2">
        <Select name="m_offering" label="I am" options={TUITION_OFFERING} invalid={invalid} />
        <Text name="m_subjects" label="Subjects" placeholder="Physics, Chemistry" required invalid={invalid} />
        <Text name="m_grades" label="Grades" placeholder="Class 9–10" max={40} invalid={invalid} />
        <Select name="m_mode" label="Mode" options={TUITION_MODES} invalid={invalid} />
        <Text name="m_fee" label="Fee" placeholder="₹2,500 / month" max={60} invalid={invalid} />
        {contact}
      </div>
    );
  if (type === "institute_ad")
    return (
      <div className="grid gap-3 rounded-xl bg-amber-50/60 p-3 @lg:grid-cols-2">
        <p className="text-xs text-amber-900 @lg:col-span-2">
          Institute ads are labelled “Promoted · Institute Ad” and always link to the institute’s parent ratings.
        </p>
        <Text name="m_eventDate" label="Event / deadline date" type="date" invalid={invalid} />
        <Text name="m_cta" label="Button text" placeholder="Book a campus visit" max={40} invalid={invalid} />
        <div className="@lg:col-span-2">{contact}</div>
      </div>
    );
  if (type === "celebration")
    return (
      <div className="bg-canvas/70 rounded-xl p-3">
        <Select name="m_kind" label="What are you celebrating?" options={CELEBRATION_KINDS} invalid={invalid} />
      </div>
    );
  return null;
}
