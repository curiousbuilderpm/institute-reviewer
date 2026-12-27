# Changelog

Each release closes feedback items from [feedback/BACKLOG.md](feedback/BACKLOG.md).
Format: `vMAJOR.MINOR.PATCH`. MINOR goes up once per feedback iteration; PATCH is for fixes between rounds.

## [Unreleased]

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
