---
status: accepted
date: 2026-12-02
decision-makers: Claude
---
# How `read-long-directories` was run

## Context and Problem Statement

A bug fix asked for by the owner: joined maps with many tiles were classed protected. Learning mode
records how it was run.

## Decision Outcome

- Proposed and pinned first; one change for the bug alone, released afterwards.
- **Spec review, 2 rounds.** Round 1 found a blocker: "no read over 64 KiB" would have caught the
  MPS body read, which the design kept as one read; and the allowance's pool was ambiguous. Both
  settled by a separate allowance for directory reads only, and the 64 KiB limit scoped to
  directory reads. Round 2: no blocker; two should-fixes (a scenario's MPS position, a rewritten
  test's fixture) fixed without another round.
- **Tests first.** Against the old walk the joined-map and 200-entry tests failed; the bound tests
  (cut short, corrupt, oversized, leftover allowance) passed already and stay as guards. A
  shared-pool mutation fails the leftover-allowance test.
- **Conformance review:** conforms, with 5 gaps: no test at exactly 1 MiB (a `<` for `<=` passed),
  scenario counts and an equivalence clause worded loosely, a corrupt-entry test that didn't pin
  where the walk ended. Fixed through the spec, then the tests; the boundary mutation now fails.
- The existing "Budget runs out in the directory" test moved onto a map without an own entry, since
  with one the directory now always fits.

### Consequences

- Good, because the reviews found the real ambiguities (pool, read limit, boundary) before release.
