# Changelog

Each release closes feedback items from [feedback/BACKLOG.md](feedback/BACKLOG.md).
Format: `vMAJOR.MINOR.PATCH`. MINOR goes up once per feedback iteration; PATCH is for fixes between rounds.

## [Unreleased]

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
