# Feedback backlog

One row per distinct user problem. Decisions follow the severity × frequency rule in [README.md](README.md).

**Severity:** S1 blocks a core task · S2 friction · S3 polish
**Decision:** Now · Next · Later · Won't · Need evidence
**Status:** Open → In build → Shipped (vX.Y.Z) → Validated / Reopened
**Issue:** every FB-ID has a GitHub issue (label `user-feedback`, milestone = target release). The issue holds the spec and acceptance criteria; this table holds the decision.

| ID | Issue | Problem (framed) | Area | Sev | Heard (participants · rounds) | Decision | Status | Release | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| FB-001 | [#1](https://github.com/curiousbuilderpm/institute-reviewer/issues/1) | Parents can't tell whether a nursery admits a child of their age, so they shortlist places that will turn them away. The age range is stored but never shown or filterable. | Search, cards, detail | S2 | 1 · R01 | Now (proposed: nearly free, data exists) | Shipped (v1.1.0) | v1.1.0
| FB-002 | [#2](https://github.com/curiousbuilderpm/institute-reviewer/issues/2) | The institution page doesn't orient a parent in the first screen. Facts (established, ages, board, fees, timings) are buried in one grey meta line. | /schools/[slug] | S2 | 1 · R01 | Now (proposed: nearly free) | Shipped (v1.1.0) | v1.1.0
| FB-003 | [#3](https://github.com/curiousbuilderpm/institute-reviewer/issues/3) | Parents misread parameter scores as amounts (4.8 on Fees read as "expensive or cheap?") rather than satisfaction, so comparisons can mislead. | Ratings everywhere | S1 | 1 · R01 | Now | Shipped (v1.1.0) | v1.1.0
| FB-004 | [#4](https://github.com/curiousbuilderpm/institute-reviewer/issues/4) | Selecting a category re-ranks scores but the written feedback doesn't follow it: a parent who cares about fees still has to read every review to find fee comments. | Directory, detail, compare | S1 | 1 · R01 | Now | Shipped (v1.1.0) | v1.1.0
| FB-005 | [#5](https://github.com/curiousbuilderpm/institute-reviewer/issues/5) | Reviews are one free-text summary, so category feedback (FB-004) can only be inferred from keywords. Parents have no place to say *why* they gave Fees a 2. | Review form | S2 | 1 · R01 (derived from FB-004) | Now (decided 2026-12-27: ship with FB-004 in v1.1.0) | Shipped (v1.1.0) | v1.1.0

## Won't do (and why)

| ID | Request | Reason |
|---|---|---|

## Open questions for the next round

Validate in round 2 (build v1.1.0):
- Can parents say what a 4.8 on Fee fairness means without help? (FB-003)
- Does the category view find the comments a parent expects? Note any it misses or gets wrong. (FB-004)
- Do parents fill the per-topic comment, and does it slow the review down? (FB-005)

- Age vs class: do parents think "2½ years" or "LKG"? State cut-off dates differ (FB-001 follow-up).
- Do category snippets build trust, or do parents need the full review one tap away? (FB-004)
