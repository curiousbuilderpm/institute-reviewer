@AGENTS.md

# Shala: project instructions

Design, data model and decisions: ARCHITECTURE.md. Feedback process: feedback/README.md.

## When the user shares user feedback

Follow feedback/README.md exactly:

1. If the paste contains names, phone numbers, emails or other identifying details, save it verbatim to `feedback/raw/` (git-ignored) and use only anonymised P1, P2… labels everywhere else. The GitHub repo is public.
2. Create `feedback/rounds/<YYYY-MM-DD>-r<NN>.md` from `_TEMPLATE.md`. Ask which build was tested if it isn't stated.
3. Update `feedback/BACKLOG.md`. Reuse an existing FB-ID when the problem repeats (increment Heard), and apply the severity × frequency rule. Show the user the proposed decisions and get agreement before building.
4. Create one GitHub issue per new FB-ID on `curiousbuilderpm/institute-reviewer` (title `[FB-0NN] <what changes>`; body sections as in `.github/ISSUE_TEMPLATE/feedback-item.yml`; labels `user-feedback`, `round-NN`, `sev:*`, `area:*`, `needs-decision` if open; milestone = target release). Repeat problems get a comment on the existing issue. Put the issue link in the backlog row.
5. Build the "Now" items. One commit per FB-ID where practical: `fix(FB-012): … (closes #12)` / `feat(FB-012): … (closes #12)`.
6. Run `npm run lint && npm run typecheck && npm test && npm run build` and check the change in the browser.
7. Add a CHANGELOG.md entry (each line links its issue), set those backlog rows to Shipped (vX.Y.Z), commit, then ask before `git tag vX.Y.Z && git push --follow-tags`. Confirm CI is green.

## Conventions

- Local dev: `npm run db:seed && npm run dev` (embedded Postgres, no install).
- Seed data stays fictional. Never add real schools with invented reviews.
- Commits in this repo use the repo-local no-reply identity already configured; don't change it.
