# Feedback → build loop

Every round of user feedback runs through four steps. Each step leaves a file in this folder or a commit, so the history of *why* each change was made stays in the repo next to the code.

```
 1. CAPTURE            2. TRIAGE                3. BUILD                 4. CLOSE THE LOOP
 raw notes  ──────►  rounds/YYYY-MM-DD-rNN.md ──► BACKLOG.md decision ──► commit "feat(FB-007): …"
 (raw/, local only)  anonymised observations     Now / Next / Later /     CHANGELOG.md entry
                     each mapped to an FB-ID     Won't / Need evidence    git tag v1.N.0 → push
                                                                          next round re-tests it
```

## The files

| File | What it holds | Committed? |
|---|---|---|
| `raw/` | Verbatim notes, recordings, transcripts, names, contact details | **No.** Git-ignored. The repo is public. |
| `rounds/YYYY-MM-DD-rNN.md` | One file per feedback round: who (anonymised), what build they saw, observations | Yes |
| `BACKLOG.md` | One row per distinct problem (FB-ID), with frequency across rounds, severity, decision and status | Yes |
| `../CHANGELOG.md` | What each release changed, and which FB-IDs it closed | Yes |

## Rules

1. **Anonymise before committing.** Participants are `P1`, `P2`, …, numbered within each round. Never commit names, phone numbers, emails, employers, children's names or school names a participant mentions about their own child. Paraphrase where a quote would identify someone.
2. **Record the build each person saw** (the version tag, e.g. `v1.0.0`). Feedback on an old build may already be fixed.
3. **Log the problem, not just the suggestion.** "Wants a map" is a solution; "can't tell which schools are near home" is the problem. Keep the user's words in the round file and write the framed problem in the backlog.
4. **One FB-ID per distinct problem.** When a later round repeats it, add to `Heard` instead of making a new row. Frequency is the evidence.
5. **Decide using severity × frequency:**

   | Severity | Meaning | Default decision |
   |---|---|---|
   | **S1** | Blocks a core task (find, compare, review, trust) | **Now**, even if heard once |
   | **S2** | Real friction or confusion; the task still gets done | **Now** if heard from 2+ participants, else **Next** |
   | **S3** | Polish or preference | **Later**, unless it's nearly free |
   | — | A request that conflicts with V1 principles (e.g. show reviewer names) | **Won't**, with the reason written down |
   | — | Unclear or contradictory | **Need evidence**: write the question for the next round |

6. **Status flow:** `Open → In build → Shipped (vX.Y.Z) → Validated` (confirmed fixed in a later round) or `Reopened`.
7. **Each iteration is a release:** commits reference FB-IDs, `CHANGELOG.md` gets an entry, then `git tag vX.Y.Z` and push with tags. CI must be green before the tag.

## Each round, step by step

1. Put the raw notes in `raw/` (or paste them into the Claude session).
2. Copy `rounds/_TEMPLATE.md` to `rounds/<date>-r<NN>.md` and fill it in, anonymised.
3. Update `BACKLOG.md`: new FB-IDs, `Heard` counts, decisions.
4. Build the **Now** items. Commit as `fix(FB-012): …` or `feat(FB-012): …`.
5. Add the `CHANGELOG.md` entry, tag, push, check CI.
6. Put the Shipped items into the next round's script to validate them.
