import Link from "next/link";
import { CITIES, SITE } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-line bg-white">
      <div className="container-page grid gap-8 py-10 text-sm sm:grid-cols-3">
        <div>
          <p className="font-semibold text-brand-800">{SITE.name}</p>
          <p className="mt-2 text-muted">{SITE.tagline}. Every reviewer is phone-verified; no reviewer identity is ever shown publicly.</p>
        </div>
        <div>
          <p className="font-semibold">Browse by city</p>
          <ul className="mt-2 grid grid-cols-2 gap-1 text-muted">
            {CITIES.map((c) => (
              <li key={c.slug}>
                <Link className="hover:text-brand-700" href={`/city/${c.slug}`}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-semibold">Trust & privacy</p>
          <ul className="mt-2 space-y-1 text-muted">
            <li><Link className="hover:text-brand-700" href="/privacy">Privacy policy (DPDP)</Link></li>
            <li><Link className="hover:text-brand-700" href="/guidelines">Review guidelines & right of reply</Link></li>
            <li><Link className="hover:text-brand-700" href="/privacy#cookies">Cookie & storage settings</Link></li>
          </ul>
        </div>
      </div>
      <p className="container-page pb-8 text-xs text-muted">
        V1 demo build. All institutions and reviews shown are fictional sample data.
      </p>
    </footer>
  );
}
