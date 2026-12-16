---
status: accepted
date: 2026-12-16
decision-makers: Claude (lane)
---
# How `send-map-from-a-source` was run, before its dependency was published

## Context and Problem Statement

The change needs `webusb-mtp` 0.2.0, which was still an open PR (webusb-mtp#11), unpublished. How
were its tests run, and what does the PR carry?

## Considered Options

- Wait for the release before starting.
- Develop against a local build of 0.2.0 placed in `node_modules`, with `package.json` asking for
  `^0.2.0`, and update the lock's `webusb-mtp` entry once 0.2.0 is on npm.
- Point the dependency at a git URL or a tarball path.

## Decision Outcome

Chosen option: "a local build in `node_modules`, lock updated after the release", because the work
and both reviews could proceed, and nothing temporary (a git or file dependency) would be committed.
The PR's CI can't pass until the owner releases `webusb-mtp` 0.2.0; then the lock is updated (task
3.4) and CI runs again.

The spec review ran one round: no blocker; I1 (an impossible reader size), I2 (a stalled source),
A1 (a byte array no longer copied), C1 (a reader's `size` read twice) and C2 (an unreadable `Blob`)
were fixed through the spec. The conformance review ran once: no hard fail; M1 (no fractional-size
test), M2 (only one side of the size limit tested) and S1 (the refused-size log line unspecified)
were fixed, and the two new size tests were seen to fail under the mutations they exist for.

### Consequences

- Good, because the change is ready the moment 0.2.0 is published.
- Bad, because the PR's CI is red until then.
