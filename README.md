# Shala: verified parent reviews of nurseries & schools in India (V1)

Glassdoor-style reviews for **nurseries and K-12 schools** across Bengaluru, Mumbai, Delhi NCR, Hyderabad and Pune.
Parents verify by phone OTP, review anonymously, and choose which of 8 parameters to rate.
Searchers pick the parameters they care about and the ranking re-weights to match.

**Shiksha Guild** (`/shiksha-guild`, v1.2.0) is a LinkedIn-style community tab for students, teachers, parents and institutes: jobs, tuition, institute announcements, clubs and celebrations, each linked back to the ratings. Open access, no sign-up needed.

> Design, ERD, API contract, compliance notes and the decision log are in **[ARCHITECTURE.md](ARCHITECTURE.md)**.
> User feedback and iteration history: **[feedback/](feedback/README.md)** → **[CHANGELOG.md](CHANGELOG.md)**.

## Quick start (no database install needed)

```bash
npm install
npm run db:seed     # embedded Postgres (PGlite) in ./.data, 28 demo institutions, ~240 reviews, 27 Guild posts
npm run dev         # http://localhost:3000
```

| Demo login (OTP shown on screen in dev) | Role |
|---|---|
| `99999 00000` | Admin: open **/admin** |
| `99999 00001` | Moderator |
| `98765 00000` | Parent with a pending review and a saved shortlist |
| any other Indian mobile | New parent |

Admin and moderator numbers only sign in locally (or with a real SMS provider). On a live site that shows codes on screen, such as the hosted beta, they are refused ([#7](https://github.com/curiousbuilderpm/institute-reviewer/issues/7)). Hosted beta setup: ARCHITECTURE.md §11.

All institutions, reviews and Guild posts in the seed are **fictional**; institutions are marked `is_demo`.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` · `typecheck` · `format` | ESLint · `tsc --noEmit` · Prettier |
| `npm test` | Vitest unit tests (moderation, scoring, validation) |
| `npm run test:e2e` | Playwright smoke tests (run `npx playwright install chromium` once first) |
| `npm run db:generate` | New migration from `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations to `DATABASE_URL` (or local PGlite) |
| `npm run db:seed` | Reset and seed demo data (**destructive**) |

## Using hosted Postgres (Supabase)

1. Create a Supabase project (Mumbai region) and copy the pooled connection string.
2. `cp .env.example .env.local`, then set `DATABASE_URL`, `AUTH_SECRET` and `ADMIN_PHONES`.
3. `npm run db:migrate`, plus `npm run db:seed` for staging only.

## Architecture at a glance

```
Browser (mobile-first, PWA) ──► Next.js App Router (SSR pages + Server Actions)
                                   │  zod validation · rate limits · PII redaction
                                   ▼
                              Drizzle ORM ──► PostgreSQL (Supabase) │ PGlite (local)
                                   │
                         OTP adapters: console │ MSG91 │ Twilio (SMS / WhatsApp)
```

## Before launch

Replace the demo data, configure a real OTP provider, get the privacy notice legally reviewed (DPDP), and appoint a grievance officer.
The full checklist is in ARCHITECTURE.md §11.
