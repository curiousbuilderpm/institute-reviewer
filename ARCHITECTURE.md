# Shala V1: architecture, decisions and iteration log

> **Status (2026-12-27):** V1 MVP built and verified locally. You can search, rank by parameter, compare, sign in with phone OTP, write a review, see it moderated and published, dispute it as a school, and export or delete your data. Before public launch you still need a real OTP provider, a hosted Postgres database, a legal review of the privacy notice, and real institution data (see §13).
>
> **North-star metric:** the share of institution pages a first-time parent visits that show **at least 3 parameter scores, each backed by 3 or more verified ratings**. This is the point at which a page is useful for comparing schools. **Demo-seed baseline: 22 of 28 institutions (79%) are decision-ready, with 160 of 224 parameter slots shown.** This is synthetic data. **There is no real baseline yet.** Measure it in the first week after launch with the query in §12.

This is the single reference file for future iterations. Update the **Decision log** (§14) whenever a V1 assumption changes. User feedback is tracked in [feedback/BACKLOG.md](feedback/BACKLOG.md) and released through [CHANGELOG.md](CHANGELOG.md).

---

## 1. Problem and scope

| | |
|---|---|
| **User** | First-time parents in Indian metros choosing a nursery, or moving a child into primary or secondary school. |
| **Their problem** | Admissions decisions rest on WhatsApp-group hearsay and school marketing. Nobody gives an objective, comparable view of fees, safety, transport, SEN support or staff stability, and parents who do speak up fear retaliation. |
| **Business risk** | A review platform about schools in India carries defamation and data-protection exposure. Trust has to run both ways: parents must be anonymous, and schools need a fair way to respond. |
| **V1 scope** | Two entity types, `nursery` and `school`. Five cities: Bengaluru, Mumbai, Delhi NCR, Hyderabad, Pune. Web app, mobile-first and PWA-installable, ready for Capacitor wrapping. |
| **Out of V1** | Coaching institutes, colleges, school-claimed profile editing, payments, native push notifications, ML-based moderation. |

### Conflicts in the brief, resolved

1. **Phone vs email verification.** §2 of the brief says *phone verification is mandatory*. §1 and §5 say *email-verified* and *mandatory email gate → optional phone*. **Decision: phone OTP (WhatsApp or SMS) is the mandatory gate. Email is optional**, used only for review-status notifications, with disposable domains blocked. Reasons: in India a phone number is far harder to farm than an email address, and WhatsApp OTP delivers better than email in this audience. **What would change this:** OTP cost above roughly ₹0.25 per verified reviewer, or SMS DLT delays above 7 days at launch. Fallback: email magic link plus a phone check only before publishing.
2. **Brand name.** "Shala" is a working name. It is set in one place: `SITE` in `src/lib/constants.ts`.
3. **Seed data is fictional.** Real localities with invented school names (`is_demo = true`). Seeding invented reviews against real, identifiable schools would be defamatory and misleading. Do not do it.

---

## 2. Tech stack (as built)

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 16.5 App Router**, React 19, TypeScript | SSR for SEO on city and institution pages; Server Actions as the API |
| Styling | Tailwind CSS v4 with design tokens in `globals.css` (`@theme`, `@utility`) | Mobile-first, no component library to carry |
| DB | **PostgreSQL** through **Drizzle ORM** | Typed schema plus SQL migrations in `drizzle/` |
| Local DB | **PGlite** (Postgres compiled to WASM), stored in `.data/pglite` | Zero-install local dev that runs the same SQL and migrations as production |
| Hosted DB | Supabase / Neon / RDS through `DATABASE_URL` (postgres-js driver) | Switching is a single environment variable |
| Validation | **Zod 4** at every trust boundary | Same schemas in server actions and tests |
| Auth | Custom phone OTP with DB-backed sessions (httpOnly cookie, sha256 token at rest) | No vendor lock-in; WhatsApp and SMS through adapters |
| Tests | **Vitest** (30 unit tests), **Playwright** smoke tests (mobile + desktop) | |
| CI | GitHub Actions: lint → typecheck → unit → build → e2e | `.github/workflows/ci.yml` |

**Cache Components is turned off** (`next.config.ts`). Every data page renders per request, so moderation decisions show up immediately and the build never needs a database. §10 covers the ISR upgrade path.

---

## 3. Folder structure

```
.
├── ARCHITECTURE.md          ← this file
├── README.md                ← setup & scripts
├── .env.example             ← every env var, documented
├── capacitor.config.json    ← app-store wrapper (points at deployed URL)
├── drizzle/                 ← SQL migrations (0000_init, 0001_constraints)
├── drizzle.config.ts
├── playwright.config.ts · vitest.config.ts
├── public/sw.js · offline.html
├── scripts/migrate.ts       ← npm run db:migrate
├── .github/workflows/ci.yml
├── tests/
│   ├── unit/                ← moderation, scoring, validation
│   └── e2e/smoke.spec.ts    ← OTP → wizard → /me, directory, auth gate
└── src/
    ├── proxy.ts             ← optimistic auth redirect for /me, /admin
    ├── db/
    │   ├── schema.ts        ← single source of truth for tables & enums
    │   ├── connect.ts       ← PGlite | postgres-js switch
    │   ├── client.ts        ← per-process singleton (server-only)
    │   └── seed.ts          ← 28 demo institutions, ~240 reviews
    ├── lib/
    │   ├── constants.ts     ← types, boards, cities, fee bands, PARAMETERS
    │   ├── validation.ts    ← zod schemas + phone normalisation
    │   ├── moderation.ts    ← PII redaction, profanity, risk flags, disposable email
    │   ├── scoring.ts       ← Bayesian average, weighted match, themes
    │   ├── queries.ts       ← read models (search, aggregates, public review projection)
    │   ├── rate-limit.ts · audit.ts · crypto.ts
    │   ├── auth/session.ts · auth/otp-provider.ts
    │   └── actions/         ← Server Actions = the write API
    │       ├── auth.ts      (otpFlow, requestOtp, verifyOtp, logout)
    │       ├── reviews.ts   (submitReview, deleteMyReview, reportReview, toggleSaved)
    │       ├── account.ts   (updateProfile, deleteAccount)
    │       └── admin.ts     (moderateReview, resolveReport, moderateReply)
    ├── components/          ← UI (server by default; "use client" where interactive)
    └── app/
        ├── page.tsx                 /            home & discovery
        ├── schools/page.tsx         /schools     directory + facets + weighting
        ├── schools/[slug]/page.tsx  /schools/:slug  institution detail
        ├── city/[city]/page.tsx     /city/:city  SEO landing (canonical)
        ├── compare/page.tsx         /compare?s=a,b,c&params=…
        ├── reviews/new/page.tsx     /reviews/new?institution=slug
        ├── login/page.tsx           /login?next=…
        ├── me/page.tsx              /me
        ├── admin/page.tsx           /admin?tab=queue|reports|replies|recent
        ├── privacy · guidelines
        ├── api/health · api/me/export · icons/[size]
        └── sitemap.ts · robots.ts · manifest.ts
```

---

## 4. Data model (ERD)

```
users ─┬─< sessions            (token_hash PK, expires_at)
       ├─< consents            (purpose, granted, policy_version)   append-only ledger
       ├─< reviews >── institutions
       │     ├─< review_ratings >── review_parameters (key PK)
       │     ├─< reports        (reporter_kind, reason, status, contact_email*)
       │     └── institution_replies (1:1, moderated right of reply)
       ├─< saved_institutions >── institutions
       └─< data_requests       (export | deletion | correction; survives user deletion)

otp_challenges   (phone_e164, code_hash, attempts, expires_at, consumed_at)
rate_limit_events(bucket, created_at)   audit_log(actor, action, entity, meta)
```

| Table | Key columns and constraints |
|---|---|
| `institutions` | `slug` unique · `type institution_type` (enum: nursery, school) · `city, locality, pincode` · `boards text[]` (GIN) · `fee_band` enum · `lat/lng` · `verification_status` (unverified / verified / claimed) · `search tsvector GENERATED` (GIN) · `is_demo` |
| `reviews` | **unique (user_id, institution_id)**, so one review per parent per institution and edits replace it · `status` (pending / approved / rejected / flagged) · `overall_rating` CHECK 1–5 · `would_recommend` · `stage` enum · `cohort_year?` · `title, summary` (CHECK 20–600 chars) · `pros/cons/advice?` · `reviewer_city` · `auto_flags jsonb` · moderation fields |
| `review_ratings` | PK (review_id, parameter_key) · `score` CHECK 1–5 · `comment?` CHECK 1–280 chars (v1.1.0, the parent's note on that one topic, screened like all review text) · FK to `review_parameters` |
| `users` | `phone_e164` unique, CHECK E.164 · `email?` · `role` (parent / moderator / admin) · `city?` |
| `reports` | Never deletes a review. "Upheld" moves the review to `flagged` for a second look. |

**Adding `coaching_institute` and `college` in V2 is additive:** `ALTER TYPE institution_type ADD VALUE …`, add the new keys to `INSTITUTION_TYPES` and to each parameter's `appliesTo`, and add new stages. No V1 table or API changes.

**Privacy by construction:** `getApprovedReviews()` in `queries.ts` returns a *public projection* that never includes `user_id`, phone, moderation notes or auto flags. The admin console shows account age and review count, never the phone number.

---

## 5. Write API: Server Action contract

All mutations are Server Actions (POST, CSRF-protected by Next's origin check). They return typed results and do not throw to the client.

```ts
type ActionResult = { ok: true; message?: string } | { ok: false; error: string; field?: string };
// error === "AUTH_REQUIRED" → client redirects to /login?next=<current>
```

| Action | Auth | Input (zod) | Limits | Effect / idempotency |
|---|---|---|---|---|
| `otpFlow(prev, form)` | – | `intent`: request / verify / change | 3 codes per phone per 15 min, 10 per IP per hour, 5 attempts per code, 10-min TTL | Request: stores a sha256 of the code and sends it through the provider. Verify: consumes the challenge, upserts the user, records consent, creates a session, redirects to a same-site `next` (open-redirect safe). |
| `submitReview(input)` | phone-verified | `reviewInputSchema` (strict: extra fields such as `status` are rejected) | 5 per user per 24 h | Redacts PII and masks profanity, then inserts with status `pending`, or `flagged` if checks fire. **Upsert on (user, institution)**: resubmitting sends the review back to moderation. Ratings are replaced in the same transaction. |
| `deleteMyReview(id)` | owner | uuid | – | Hard delete (ratings cascade); audited |
| `reportReview(input)` | optional | `reportSchema` | 10 per IP per day | Opens a report. Institutions must give an official email and may propose a public reply (one per review, upserted, status `pending`). The review stays visible. |
| `toggleSaved(id)` | user | uuid | – | Idempotent toggle; `{ ok, saved }` |
| `updateProfile(prev, form)` | user | email (disposable blocked), city | – | Records an email-consent row |
| `deleteAccount(prev, form)` | user | `confirm === "DELETE"` | – | DPDP erasure: hard-deletes the user (everything cascades) and keeps a PII-free `data_requests` row |
| `moderateReview(form)` | moderator or admin | id, decision, note | – | Sets status; audited; repeatable |
| `resolveReport(form)` | moderator or admin | id, upheld or dismissed | – | Upheld moves the review to `flagged` (hidden) for re-review |
| `moderateReply(form)` | moderator or admin | id, approved or rejected | – | Publishes or rejects the school's reply |

**Read endpoints (route handlers):**
- `GET /api/health` returns `{status:"ok",db:"ok",latencyMs}`, or 503 `{status:"degraded"}`.
- `GET /api/me/export` returns a JSON attachment of everything held about the user, or 401 `{error:{code:"AUTH_REQUIRED"}}`.

**URL state (shareable, SSR):** `/schools?q&city&type&board&fee&verified=1&params=fees,safety&sort=match|reviews|name&page`. Parsed with `directoryQuerySchema`; invalid values are dropped silently, never thrown.

---

## 6. Key flows

**Write a review.** Pick the institution → basics (overall ★, recommend yes/no, stage, optional year and board, headline, summary of 20+ characters) → **parameter selector** (choose any of 8, rate only those) → optional pros, cons and advice → attestations. The draft autosaves to `localStorage`. If the parent is not signed in, the last step sends them to phone OTP and returns them to the restored draft. On submit they land on `/me` with the status shown.

**Moderation.** Queue order: `flagged` first, then oldest-first (FIFO SLA). Each card shows auto-flags (`PII: phone`, `Risk: names-individual`, and so on), the author's account age and review count, and the ratings. Actions: Approve, Reject (with a note shown to the author), Escalate.

**Report / right of reply.** Any review → "Report or respond" → parent or school. A school dispute needs an official email, which moderators verify out of band. Upholding a report hides the review for a second look; it is **never auto-deleted**.

---

## 7. Ranking and comparison maths (`src/lib/scoring.ts`)

- **Bayesian average per parameter:** `(m·C + avg·n) / (C + n)`, with prior `m = 3.6` and `C = 3`. One 5★ review can't beat forty 4.6★ reviews.
- **Weighted match** = mean of the Bayesian scores over the parameters the parent selected. A parameter with no ratings contributes the prior (neutral), so a school gains nothing from being unrated on what you care about. `coverage` (the share of selected parameters that have ratings) is returned for a future UI hint.
- **Display threshold:** a parameter's average is shown only at **3 or more ratings** (`MIN_RESPONSES_TO_SHOW`). Below that the UI shows "n/3 ratings".
- **Themes:** a transparent keyword lexicon over approved pros and cons. Auditable by moderators; swap for an LLM classifier later.
- **Meaning of a score (v1.1.0):** every score is parent satisfaction, 1–5, higher always better. `PARAMETERS` in `constants.ts` holds each parameter's `low` / `high` anchor text, the single source for the UI.
- **Category snippets (v1.1.0, `src/lib/snippets.ts`):** for a selected parameter, show only what parents said about it. Order: the parent's own topic comment (`review_ratings.comment`, exact), then sentences from summary / liked / could-improve / advice that contain one of the parameter's `keywords` (whole word, optional plural, no prefixes). Tone comes from the field (liked / could improve / said) or, for topic comments, the score. Only the public projection of approved reviews is matched. Keyword matching is approximate; measure it with the precision check in §12 before replacing it with a classifier.

---

## 8. Trust, safety and India compliance

| Control | Where |
|---|---|
| Phone OTP mandatory to review; phone never rendered publicly (masked in `/me`) | `actions/auth.ts`, `validation.maskPhone` |
| OTP hashed with a pepper; constant-time compare; attempt cap; TTL | `crypto.ts` |
| Sessions: random 256-bit token in an httpOnly SameSite=Lax cookie, only the sha256 stored | `auth/session.ts` |
| Rate limits on OTP, reviews and reports (Postgres sliding window; IPs hashed) | `rate-limit.ts` |
| PII redaction (phone, email, Aadhaar, PAN, URL) **before storage** | `moderation.redactPii` |
| Profanity masking (English plus Hindi transliterations); allegation and named-individual flags | `moderation.screen` |
| Disposable-email blocking | `moderation.isDisposableEmail` |
| Moderation queue and report workflow, all decisions audited | `actions/admin.ts`, `audit_log` |
| DPDP: per-purpose consent ledger with policy version, data export, instant erasure, grievance contact, children's-data clause | `/privacy`, `/me#privacy`, `consents`, `data_requests` |
| Cookie and storage controls: essential only by default, analytics opt-in | `CookieBanner`, `StorageSettings` |
| Security headers (nosniff, frame DENY, referrer, permissions) | `next.config.ts` |
| Mass-assignment guard: strict zod objects | `reviewInputSchema.strict()` |

> ⚖️ **The privacy policy is a draft and needs legal review before launch** (this is flagged on the page itself). Check it against the DPDP Rules timelines, intermediary obligations under the IT Rules 2021 if Shala is treated as an intermediary, and defamation exposure (IPC/BNS) for publishing allegations.

---

## 9. Mobile, PWA and app-store readiness

- Mobile-first layouts, a bottom tab bar on phones (`MobileTabBar`), safe-area insets, 44px+ tap targets.
- `manifest.webmanifest`, PNG icons generated at `/icons/192` and `/icons/512`, a service worker with an offline page (registered in production only; personal pages are never cached).
- **Capacitor:** the app uses SSR and Server Actions, so a static export is not possible. `capacitor.config.json` points `server.url` at the deployed site. Steps: `npm i -D @capacitor/cli @capacitor/core @capacitor/ios @capacitor/android`, then `npx cap add ios android`, set `server.url`, then `npx cap open ios`. For store approval (Apple guideline 4.2), add at least one native capability (push notifications for review status, or a native share sheet) before submitting.

---

## 10. Performance and scale path

| Now (V1) | When it hurts | Next step |
|---|---|---|
| Aggregates computed per request from `review_ratings` | Above ~5k approved reviews per city | Materialised view `institution_param_stats`, refreshed by `moderateReview` |
| Facets counted in memory over the city + text result set (≤2,000 rows) | Catalogue above ~2k institutions per city | SQL facet queries or Typesense / Meilisearch |
| SSR every request (Cache Components off) | High traffic on institution pages | Turn on `cacheComponents`; `'use cache'` + `cacheTag('inst:'+slug)` on read models; `revalidateTag` in moderation actions |
| Postgres-backed rate limiter | Many app instances | Upstash Redis |
| In-process OTP adapters | — | Queue retries; add WhatsApp magic link as a second factor option |

---

## 11. Local development and manual steps before `git push`

```bash
npm install
npm run db:seed      # creates .data/pglite and seeds demo data
npm run dev          # http://localhost:3000
```

Demo logins (the OTP appears on screen while `OTP_PROVIDER=console`): **Admin** `99999 00000` · **Moderator** `99999 00001` · **Parent with data** `98765 00000`. Any other valid Indian mobile creates a new parent account.

**Manual steps (owner: you):**
1. `git init && git add . && git commit`, then create the GitHub repo and push. `.env*` is git-ignored apart from `.env.example`.
2. **Supabase:** create a project in the Mumbai region (`ap-south-1`) for data residency, copy the pooled connection string into `DATABASE_URL`, then run `npm run db:migrate` and (staging only) `npm run db:seed`.
3. **OTP provider:** MSG91 (needs DLT entity and template registration with your telecom operator, typically 3–7 working days) or Twilio Verify; WhatsApp needs an approved Meta Business template. Set `OTP_PROVIDER` and the keys.
4. Set `AUTH_SECRET` (`openssl rand -base64 32`), `ADMIN_PHONES` and `NEXT_PUBLIC_SITE_URL` in the host's environment (Vercel or other).
5. Legal review of `/privacy` and `/guidelines`. Appoint a Grievance Officer and replace the placeholder email.
6. Replace the demo institutions with real catalogue data (UDISE+ public data, board affiliation lists), with `is_demo = false`.

---

## 12. Measurement

| Metric | Definition | Query / source |
|---|---|---|
| **North star:** decision-ready pages | % of institution pageviews where ≥3 parameters have ≥3 ratings | `SELECT institution_id FROM review_ratings rr JOIN reviews r ON r.id = rr.review_id WHERE r.status='approved' AND parameter_key <> 'overall' GROUP BY institution_id, parameter_key HAVING count(*) >= 3`, then count parameters per institution ≥ 3, weighted by pageviews (analytics, opt-in) |
| Review completion | submitted / wizard starts | Needs client events. **Not instrumented yet.** Add on analytics opt-in. |
| OTP conversion | verified / codes requested | `otp_challenges` (consumed_at not null / total) |
| Moderation SLA | median time from `created_at` to `moderated_at` | `reviews` |
| Parameter opt-in depth | average detail parameters per review | `review_ratings` |
| Dispute rate | reports per 100 approved reviews, % upheld | `reports` |
| Topic comment rate (v1.1.0) | % of detail ratings that carry a comment | `review_ratings` (comment not null / parameter_key <> 'overall') |
| Snippet coverage (v1.1.0) | % of institution × parameter pairs with ≥ 1 matching snippet | `countTopic()` over approved reviews |
| Snippet precision (v1.1.0) | % of keyword-matched sentences a human judges on-topic | Manual: label 50 random snippets per round. **No baseline yet.** |

---

## 13. Known gaps (V1 → V1.1)

- Edit flow re-submits the whole review; there is no edit history shown to moderators.
- Moderators verify institution emails manually; no domain-verification automation yet.
- No email notifications yet (the email field is captured with consent; the sender is not wired up).
- Playwright e2e tests are written and wired into CI but were **not run locally** (they need the Chromium download). Every flow was verified by hand in the browser on 2026-12-27.
- `/compare` is `noindex`; city × board landing pages (e.g. `/city/pune?board=CBSE`) are canonicalised to the city page. Dedicated board pages would be an SEO win.

---

## 14. Decision log

| Date | Decision | Rationale | Owner | What would change it |
|---|---|---|---|---|
| 2026-12-27 | Phone OTP mandatory, email optional | Harder to farm in India; WhatsApp reach | Product | OTP cost or DLT delay (see §1) |
| 2026-12-27 | Reviews always pre-moderated; reports never auto-delete | Defamation risk; fairness to schools | Product + Legal | Volume above moderator capacity. Then: auto-approve clean reviews from accounts older than 30 days |
| 2026-12-27 | Bayesian prior m=3.6, C=3; display threshold 3 | Small-sample fairness | Product | Re-fit m to the real platform mean after 1k reviews |
| 2026-12-27 | Cache Components off, SSR everywhere | Immediate moderation consistency; build needs no DB | Eng | Traffic or TTFB targets (§10) |
| 2026-12-27 | Fictional seed data only | Defamation | Product | Never |
| 2026-12-27 | v1.1.0: child's age is a URL filter only, never stored | DPDP: no child data processed for a search | Product | A parent account feature that needs it, with consent |
| 2026-12-27 | v1.1.0: category feedback by keyword lexicon, plus parent-tagged topic comments (FB-004 + FB-005 shipped together) | Transparent and testable; topic comments give exact data for new reviews | Product | Snippet precision below ~80% in round 2 |
