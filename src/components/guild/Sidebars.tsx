import Link from "next/link";
import type { GuildProfile } from "@/db/schema";
import { cityName } from "@/lib/constants";
import { GUILD_PATH, personaLabel } from "@/lib/guild/constants";
import type { ClubView, getSpotlight } from "@/lib/guild/queries";
import { ProgressRing } from "@/components/ui";
import { Avatar } from "./Avatar";

/** Profile-strength steps, in the order we nudge people through them. */
function profileSteps(v: GuildProfile) {
  return [
    { done: !!v.personaTag, next: "Pick your role" },
    { done: !!v.headline?.trim(), next: "Add a headline" },
    { done: !!v.city, next: "Add your city" },
    { done: !!v.institutionId, next: "Link your school" },
    { done: !!v.bridgeNotes?.trim(), next: "Fill in your Bridge section" },
  ];
}

/** Left rail: who you are on the Guild (or an invitation to start). */
export function ViewerCard({ viewer, signedIn }: { viewer: GuildProfile | null; signedIn: boolean }) {
  if (!viewer)
    return (
      <div className="card overflow-hidden">
        <div className="from-brand-700 to-brand-500 h-14 bg-gradient-to-r" />
        <div className="-mt-7 space-y-2 px-4 pb-4">
          <Avatar name="You" seed="guest" size="lg" />
          <p className="font-semibold">Welcome to Shiksha Guild</p>
          <p className="text-muted text-sm">
            The professional network for Indian schools. Browse freely; post, comment or join a club without signing up.
          </p>
          {!signedIn && (
            <p className="text-muted text-xs">
              <Link href="/login?next=/shiksha-guild" className="text-brand-700 font-medium hover:underline">
                Sign in
              </Link>{" "}
              to keep your Guild profile across devices.
            </p>
          )}
        </div>
      </div>
    );
  const persona = personaLabel(viewer.personaTag);
  return (
    <div className="card overflow-hidden">
      <div className="from-brand-700 to-brand-500 h-14 bg-gradient-to-r" />
      <div className="-mt-7 px-4 pb-4">
        <Avatar name={viewer.displayName} seed={viewer.id} persona={viewer.personaTag} size="lg" />
        <p className="mt-2 font-semibold">
          <Link href={`${GUILD_PATH}/people/${viewer.id}`} className="hover:text-brand-700 hover:underline">
            {viewer.displayName}
          </Link>
        </p>
        <p className="text-muted text-sm">
          {viewer.headline ??
            ([persona, viewer.city ? cityName(viewer.city) : null].filter(Boolean).join(" · ") ||
              "Shiksha Guild member")}
        </p>
        <ProfileStrength viewer={viewer} />
        <div className="mt-3 flex gap-2 text-sm">
          <Link href={`${GUILD_PATH}/profile`} className="btn-secondary flex-1 px-3 py-1.5 text-xs">
            Edit profile
          </Link>
          <Link href={`${GUILD_PATH}/people/${viewer.id}`} className="btn-ghost flex-1 px-3 py-1.5 text-xs">
            View
          </Link>
        </div>
        {!viewer.userId && !signedIn && (
          <p className="text-muted mt-3 text-xs">
            You’re posting as a guest on this device.{" "}
            <Link href="/login?next=/shiksha-guild" className="text-brand-700 font-medium hover:underline">
              Sign in
            </Link>{" "}
            to use the Guild on other devices.
          </p>
        )}
      </div>
    </div>
  );
}

/** Profile strength (Duolingo progress): how complete the profile is, and the one next step. */
function ProfileStrength({ viewer }: { viewer: GuildProfile }) {
  const steps = profileSteps(viewer);
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  return (
    <div className="mt-3 flex items-center gap-3 rounded-xl bg-canvas p-2.5">
      <ProgressRing value={done} max={steps.length} label={`Profile ${done} of ${steps.length} complete`} />
      <div className="min-w-0 text-xs">
        <p className="font-semibold">{next ? "Profile strength" : "Profile complete"}</p>
        {next ? (
          <Link href={`${GUILD_PATH}/profile`} className="text-brand-700 hover:underline">
            Next: {next.next}
          </Link>
        ) : (
          <p className="text-muted">People can find and trust you.</p>
        )}
      </div>
    </div>
  );
}

export function ClubsMini({ clubs }: { clubs: ClubView[] }) {
  return (
    <section className="card p-4" aria-labelledby="clubs-mini">
      <h2 id="clubs-mini" className="text-sm font-semibold">
        Clubs
      </h2>
      <ul className="mt-2 space-y-1">
        {clubs.map((c) => (
          <li key={c.slug}>
            <Link
              href={`${GUILD_PATH}/clubs/${c.slug}`}
              className="hover:bg-canvas flex items-center gap-2 rounded-lg px-1.5 py-1.5 text-sm"
            >
              <span aria-hidden>{c.icon}</span>
              <span className="flex-1 truncate">{c.name}</span>
              {c.joined ? (
                <span className="badge bg-brand-50 text-brand-800">Joined</span>
              ) : (
                <span className="text-muted text-xs">{c.memberCount}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Spotlight = Awaited<ReturnType<typeof getSpotlight>>;

/** Right rail: discovery. Every institute links to its ratings page. */
export function SpotlightRail({ spotlight }: { spotlight: Spotlight }) {
  return (
    <div className="space-y-4">
      {spotlight.institutes.length > 0 && (
        <section className="card p-4" aria-labelledby="spot-inst">
          <h2 id="spot-inst" className="text-sm font-semibold">
            Active institutes
          </h2>
          <p className="text-muted text-xs">Most talked about this quarter</p>
          <ul className="mt-3 space-y-3">
            {spotlight.institutes.map((i) => (
              <li key={i.id} className="flex items-start gap-2.5">
                <span aria-hidden className="bg-canvas grid size-9 shrink-0 place-items-center rounded-lg">
                  🏫
                </span>
                <div className="min-w-0 text-sm leading-tight">
                  <Link
                    href={`/schools/${i.slug}`}
                    className="hover:text-brand-700 line-clamp-2 font-medium hover:underline"
                  >
                    {i.name}
                  </Link>
                  <p className="text-muted mt-0.5 text-xs">
                    {i.rating !== null && i.reviewCount >= 3 ? `★ ${i.rating.toFixed(1)} · ` : ""}
                    {i.posts} post{i.posts > 1 ? "s" : ""} ·{" "}
                    <Link href={`${GUILD_PATH}?institution=${i.slug}`} className="hover:text-brand-700 hover:underline">
                      See posts
                    </Link>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {spotlight.upcoming.length > 0 && (
        <section className="card p-4" aria-labelledby="spot-upcoming">
          <h2 id="spot-upcoming" className="text-sm font-semibold">
            Upcoming at institutes
          </h2>
          <ul className="mt-3 space-y-2.5">
            {spotlight.upcoming.map((u) => {
              const d = new Date(`${u.date}T00:00:00`);
              return (
                <li key={u.id} className="flex items-start gap-2.5">
                  <span className="border-line grid w-10 shrink-0 rounded-lg border text-center leading-tight">
                    <span className="bg-brand-700 rounded-t-lg text-[10px] font-semibold text-white uppercase">
                      {d.toLocaleDateString("en-IN", { month: "short" })}
                    </span>
                    <span className="py-0.5 text-sm font-bold">{d.getDate()}</span>
                  </span>
                  <Link
                    href={`${GUILD_PATH}/posts/${u.id}`}
                    className="hover:text-brand-700 line-clamp-2 text-sm hover:underline"
                  >
                    {u.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {spotlight.celebrations.length > 0 && (
        <section className="card p-4" aria-labelledby="spot-cel">
          <h2 id="spot-cel" className="text-sm font-semibold">
            🎉 Recent celebrations
          </h2>
          <ul className="mt-2 space-y-2">
            {spotlight.celebrations.map((c) => (
              <li key={c.id} className="text-sm leading-tight">
                <Link
                  href={`${GUILD_PATH}/posts/${c.id}`}
                  className="hover:text-brand-700 line-clamp-2 hover:underline"
                >
                  {c.title}
                </Link>
                <span className="text-muted text-xs">{c.author}</span>
              </li>
            ))}
          </ul>
          <Link
            href={`${GUILD_PATH}/celebrations`}
            className="text-brand-700 mt-3 inline-block text-xs font-semibold hover:underline"
          >
            All celebrations →
          </Link>
        </section>
      )}
      <section className="card text-muted p-4 text-xs">
        <p>
          Shiksha Guild is open to everyone. Be kind, keep children’s details private, and report anything that isn’t
          right.{" "}
          <Link href="/guidelines" className="text-brand-700 font-medium hover:underline">
            Community guidelines
          </Link>
        </p>
      </section>
    </div>
  );
}
