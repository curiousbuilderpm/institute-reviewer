# Feedback backlog

One row per distinct user problem. Decisions follow the severity × frequency rule in [README.md](README.md).

**Severity:** S1 blocks a core task · S2 friction · S3 polish
**Decision:** Now · Next · Later · Won't · Need evidence
**Status:** Open → In build → Shipped (vX.Y.Z) → Validated / Reopened
**Issue:** every FB-ID has a GitHub issue (label `user-feedback`, milestone = target release). The issue holds the spec and acceptance criteria; this table holds the decision.

| ID | Issue | Problem (framed) | Area | Sev | Heard (participants · rounds) | Decision | Status | Release | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| FB-001 | [#1](https://github.com/curiousbuilderpm/institute-reviewer/issues/1) | Parents can't tell whether a nursery admits a child of their age, so they shortlist places that will turn them away. The age range is stored but never shown or filterable. | Search, cards, detail | S2 | 1 · R01 | Now (proposed: nearly free, data exists) | Open | | [R01-01](rounds/2026-12-27-r01.md) |
| FB-002 | [#2](https://github.com/curiousbuilderpm/institute-reviewer/issues/2) | The institution page doesn't orient a parent in the first screen. Facts (established, ages, board, fees, timings) are buried in one grey meta line. | /schools/[slug] | S2 | 1 · R01 | Now (proposed: nearly free) | Open | | [R01-02](rounds/2026-12-27-r01.md) |
| FB-003 | [#3](https://github.com/curiousbuilderpm/institute-reviewer/issues/3) | Parents misread parameter scores as amounts (4.8 on Fees read as "expensive or cheap?") rather than satisfaction, so comparisons can mislead. | Ratings everywhere | S1 | 1 · R01 | Now | Open | | [R01-03](rounds/2026-12-27-r01.md) |
| FB-004 | [#4](https://github.com/curiousbuilderpm/institute-reviewer/issues/4) | Selecting a category re-ranks scores but the written feedback doesn't follow it: a parent who cares about fees still has to read every review to find fee comments. | Directory, detail, compare | S1 | 1 · R01 | Now | Open | | [R01-04, R01-05](rounds/2026-12-27-r01.md) |
| FB-005 | [#5](https://github.com/curiousbuilderpm/institute-reviewer/issues/5) | Reviews are one free-text summary, so category feedback (FB-004) can only be inferred from keywords. Parents have no place to say *why* they gave Fees a 2. | Review form | S2 | 1 · R01 (derived from FB-004) | Need decision: include in v1.1.0 or wait for FB-004 keyword accuracy | Open | | [R01-04](rounds/2026-12-27-r01.md) |

## Won't do (and why)

| ID | Request | Reason |
|---|---|---|

## Open questions for the next round

- Age vs class: do parents think "2½ years" or "LKG"? State cut-off dates differ (FB-001 follow-up).
- Do category snippets build trust, or do parents need the full review one tap away? (FB-004)
