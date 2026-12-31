# Changelog

Each release closes feedback items from [feedback/BACKLOG.md](feedback/BACKLOG.md).
Format: `vMAJOR.MINOR.PATCH`. MINOR goes up once per feedback iteration; PATCH is for fixes between rounds.

## [Unreleased]

## [v1.3.0] — 2026-12-31

UI redesign, borrowing one proven pattern per job from five reference products. No data model or API changes.

- **Discovery (Airbnb):** home search bar with Where / Child's age / School segments, a category rail (Nurseries, boards, Under ₹50k, Verified only, Map view), filter pills in the directory, cards with a generated cover, shortlist heart and match score.
- **Map view (Airbnb):** List / Map switch in the directory (`?view=map`). Score pins on an OpenStreetMap map beside the result list; the map loads only when Map view is opened. Privacy notice updated (policy version 2026-12-v2).
- **Scores and status (Linear):** one colour per meaning everywhere: green 4.0+, neutral 3.3–3.9, amber below 3.3; status badges for Claimed, Verified listing, review status and moderation queues. Compare is a dense table grouped into Summary, Facts and Parent ratings, with score chips and a "Best" marker.
- **Progressive disclosure (Notion):** "How scores work", topics that still need ratings and each topic's 1★ / 5★ meaning sit behind toggles, so pages stay short.
- **Progress and warmth (Duolingo):** the review form shows "Step X of 5" with a segmented progress bar; school pages show how many topics have enough ratings; Guild profiles show profile strength and the next step; club cards have a colour band per category; empty states have illustrations.
- Wrapped "a · b · c" lines no longer start with a dot.

## [v1.2.2] — 2026-12-27

Hosted beta stability fix.

- **Pages no longer hang on Supabase's transaction pooler.** Profile pages (several queries at once) could stall the pooler, after which every page on the live site hung or errored. The database client now sends one query at a time per connection (`max_pipeline: 1`) and gives up after 15 seconds (`query_timeout`) instead of hanging.

## [v1.2.1] — 2026-12-27

Hosted feedback beta hardening.

- **Staff can't sign in with on-screen codes on the live site** ([#7](https://github.com/curiousbuilderpm/institute-reviewer/issues/7), SEC-001). When a production build shows sign-in codes on screen (`OTP_PROVIDER=console` + `ALLOW_CONSOLE_OTP=true`, as on the Vercel beta), admin and moderator numbers, and numbers in `ADMIN_PHONES`, get "This account can't sign in here." and no code; the verify step re-checks and writes an `auth.staff_blocked` audit entry. Parents and new numbers are unaffected. Staff moderate from `npm run dev` pointed at the same database, or on the live site once a real SMS/WhatsApp provider is set. Unit and e2e tests added.
- Deploy notes for the hosted beta (Supabase transaction pooler, Vercel settings) in ARCHITECTURE.md §11.

## [v1.2.0] — 2026-12-27

New requirement [REQ-001 / #6](https://github.com/curiousbuilderpm/institute-reviewer/issues/6): **Shiksha Guild**, a LinkedIn-style network for students, teachers, parents and institutes, as a new tab.

- **Shiksha Guild tab** (`/shiksha-guild`) in the header and the mobile tab bar, with a 3-column layout: profile and sections, the page, and a spotlight of active institutes, upcoming events and celebrations.
- **Open access:** browse, post, comment, react, save and join clubs with no sign-up. Optional self-declared labels: Teacher, Parent, Student, Staff, Institute.
- **Six post types** with type-specific fields: Job, Tuition, Institute Ad, Celebration, Club Update, Discussion. Tags, an optional link, school/institute reference, city.
- **Sub-views:** Feed, Jobs & Tuition board (subject and mode filters), Institute Market (every post labelled "Promoted · Institute Ad"), Clubs & Networking (Gaming, Hobby, Book, Inter-School Networking), Celebrations, Saved, profiles with a Future LinkedIn Bridge section.
- **Filters and sorts:** keyword, city, type; Recent, Most engaged, Jobs & Tuition, Celebrations.
- **Engagement:** 4 reactions, comments with replies, save, share/copy link, report.
- **Ratings cross-links:** entity cards on posts link to the ratings page; institution pages show an "On Shiksha Guild" box.
- **Safety:** contact details removed from free text, allegation/profanity terms held for a moderator, 3 reports auto-hide, rate limits, no DMs, new **Shiksha Guild** moderation tab.
- Privacy notice, data export and sitemap updated. Migration `0003_shiksha_guild` (additive, 8 tables). No new environment variables.

## [v1.1.0] — 2026-12-27

Feedback round 1 ([R01](feedback/rounds/2026-12-27-r01.md)). Every item is a GitHub issue with the full spec and acceptance criteria.

- **Filter by child's age** ([#1](https://github.com/curiousbuilderpm/institute-reviewer/issues/1), FB-001). "Child's age" selector on the home search and the directory (URL `age=2.5`); results keep only institutions that admit that age; cards show "Ages 1.5–6". The age is never stored.
- **"At a glance" card** ([#2](https://github.com/curiousbuilderpm/institute-reviewer/issues/2), FB-002). First thing under an institution's name: about, established, ages admitted, grades, board, annual fee, listing status with its meaning, location and map link. Replaces the grey meta line.
- **What a rating means** ([#3](https://github.com/curiousbuilderpm/institute-reviewer/issues/3), FB-003). Labels reworded so none reads as an amount (Fees → Fee fairness, Safety → Safety & hygiene, …). Every parameter shows what 1★ and 5★ mean: tap a score's label, under each compare row, and under each rating in the review form. One legend: "Scores are parent satisfaction, 1–5. Higher is always better." The fee band sits beside every Fee fairness score.
- **Feedback filtered by category** ([#4](https://github.com/curiousbuilderpm/institute-reviewer/issues/4), FB-004). Institution page: "What parents say about…" chips with counts (`?about=fees`); each review then shows only its sentences on that topic, tagged Liked / Could improve, with its score and the full review one tap away. Directory cards quote up to 2 snippets for the first selected category; compare gets a "What parents say" row per selected category. Keyword matching per sentence, unit-tested per category.
- **Per-topic comment in the review form** ([#5](https://github.com/curiousbuilderpm/institute-reviewer/issues/5), FB-005). Optional one-line comment under each rated parameter, screened like all review text, shown to moderators, and shown first in category views. Migration `0002_rating_comments` (additive).
- Fix: the institution page no longer overflows horizontally on phones.

## [v1.0.0] — 2026-12-27

First build shown to users (feedback round 1 was run on this build).

- Directory and search with faceted filters (city, type, board, fee, verified) and parameter-weighted ranking
- Institution pages: parameter breakdown (shown at 3+ ratings), pros/cons themes, verified review feed
- Side-by-side comparison of up to 3 institutions
- Review wizard: baseline fields plus parameters the parent selects, draft autosave, phone OTP gate
- Moderation console: flagged/pending queue, reports and disputes, school replies
- Privacy: PII redaction, anonymised reviewer display, data export, account deletion, cookie controls
- PWA manifest and offline page; Capacitor config
- CI: lint, typecheck, unit tests, build, Playwright smoke tests
