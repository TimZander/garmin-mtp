---
status: accepted
date: 2026-12-16
decision-makers: the owner (the request, issue #20); Claude (lane) for the shape
---
# `sendMap` sends from a byte array, a Blob or a reader

## Context and Problem Statement

`sendMap` took the whole file as a `Uint8Array`, so a caller holding a map as a `Blob` had to copy it
into memory first, and `webusb-mtp` 0.1 copied it again behind the container header. For maps of a
few hundred MB that can fail on a phone. `webusb-mtp` 0.2.0 streams a data phase from a `Blob` or a
reader, one 64 KiB chunk at a time. How should `sendMap` take its file?

## Considered Options

- Keep `Uint8Array` only and let callers wait for a later API.
- Its own source type for `sendMap`.
- `webusb-mtp`'s `ByteSource` (`Uint8Array | Blob | ByteReader`), passed straight down.

## Decision Outcome

Chosen option: "`webusb-mtp`'s `ByteSource`", because both libraries then take the same sources and
`sendMap` stays a thin layer. The size is read once, before the announcement, and is what is
announced, compared on read-back and reported in a mismatch. Sources are told apart by shape, as in
`webusb-mtp`. The "accepted all N bytes" log line takes N from the size `webusb-mtp` passes to
`onDataWritten`, since the payload it passes for a streamed send is empty.

A failing source needs no new code: after the announcement any error that isn't a response or a
timeout is already `broken` with `partialFile`, and a stalled source times out on the connection's
operation timeout (not the write timeout), so it is a `timeout` with `partialFile`.

### Consequences

- Good, because a `Blob` send holds one 64 KiB chunk instead of the file twice.
- Good, because existing `Uint8Array` callers keep compiling and working.
- Bad, because a byte array is no longer copied, so it must stay unchanged until the send resolves;
  the read-back check (name and size) wouldn't notice changed bytes. The README says so.
- Bad, because `garmin-mtp` 0.3.0 needs `webusb-mtp` 0.2.0 on npm before its CI can pass.
