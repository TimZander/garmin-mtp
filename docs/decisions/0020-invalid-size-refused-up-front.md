---
status: accepted
date: 2026-12-16
decision-makers: the owner (accepted 2026-12-16); Claude (lane) proposed it
---
# A size no data phase can carry is refused up front, as `invalid-size`

## Context and Problem Statement

A reader can state any `size`. One that isn't a whole number from 0 to 4,294,967,283 (the most a
u32 container length can state after its 12-byte header) would be announced (ObjectInfo's u32 wraps
-1 to 0xFFFFFFFF), then refused by `webusb-mtp`'s `sendObject`, which `sendMap` reported as `broken`,
closing the device and possibly leaving an empty file. A byte array could never have such a size,
so this case is new with readers.

## Considered Options

- Let it through: `broken`, a closed device, a possible empty file.
- Refuse it before the announcement as `mismatch`, which means something else (a read-back that
  differs).
- Refuse it before the announcement with a new kind, `invalid-size`, like `name-too-long` (ADR 0012).

## Decision Outcome

Chosen option: "a new kind `invalid-size`", because it sends nothing, keeps the connection, names
the problem, and follows the precedent of `name-too-long`. The log gets an error line with the size
and the limit.

### Consequences

- Good, because a caller's mistake doesn't cost the connection or leave a file.
- Bad, because `WatchErrorKind` widens: a caller with an exhaustive `switch` gets a type error. The
  owner accepted this on 2026-12-16 (open question 2 of the change).
