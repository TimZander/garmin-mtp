## Context

`webusb-mtp` 0.2.0 adds `ByteSource = Uint8Array | Blob | ByteReader` to `sendObject`, reads it one
chunk at a time, and changes the data-phase callbacks to `(code, data: DataPhaseReport)` (breaking).

## Decisions

1. **Re-use `webusb-mtp`'s types.** `sendMap(conn, fileName, source: ByteSource, …)`; the type is
   imported from `webusb-mtp`, not redefined, so both libraries take the same sources.
2. **The size comes from the source once.** `objectCompressedSize` is the byte array's length or
   the `Blob`'s or reader's `size`, read once before the announcement; the read-back check and its
   message use that same number. `webusb-mtp` reads `size` again for the data phase's header, so a
   reader's `size` must not change during a send (the README says so; spec review C1).
3. **The source is told apart by shape**, as in `webusb-mtp` (a `Uint8Array` tag, else `size`), so
   an array from another realm works.
4. **The log uses the reported size.** `webusb-mtp` 0.2.0's data-phase callbacks get
   `(code, data: DataPhaseReport)`: `data.size` always, `data.bytes` only for a byte-array payload
   (its ADR 0019, a breaking change the owner accepted). "The watch accepted all N bytes" takes N
   from `data.size`; the SendObjectInfo hex dump uses `data.bytes`. The log lines are unchanged.
5. **An impossible size is refused up front, with a new kind `invalid-size`.** Left alone, a size
   that no data phase can state would be announced (ObjectInfo's u32 wraps -1 to 0xFFFFFFFF), then
   refused by `sendObject`, which `sendMap` reports as `broken` and closes the device, possibly
   leaving an empty file. Refusing it before the announcement, like `name-too-long` (ADR 0012),
   sends nothing and keeps the connection (spec review I1). Open question 2.
6. **A stalled source is a `timeout`.** `webusb-mtp` counts read time as send time: a read that
   doesn't resolve within the connection's operation timeout (not the write timeout) times out the
   SendObject, closes the device after its diagnosis, and `sendMap` reports `timeout` with
   `partialFile` (spec review I2). The diagnosis notes the watch's status, though the cause was the
   source.
7. **A byte array must stay unchanged until the send resolves.** `webusb-mtp` 0.2.0 no longer
   copies it, and the read-back check compares only name and size, so changed bytes would go
   unnoticed; the README says so (spec review A1).
8. **A failing source is `broken`.** `webusb-mtp` breaks the session and closes the device on a
   source error; `sendMap` already maps any non-response, non-timeout failure after the
   announcement to `broken` with `partialFile`, so nothing new is needed but a test.

## Open questions

1. **Version.** *Assumption:* 0.3.0, released by the owner after `webusb-mtp` 0.2.0. `garmin-mtp`'s
   own API stays additive: the callback change is internal to `connectWatch`.
2. **A new error kind.** `invalid-size` widens `WatchErrorKind`. *Answered by the owner
   (2026-12-16): accepted* (ADR 0020).

## Risks

- CI can't pass until `webusb-mtp` 0.2.0 is published: the lock needs its registry entry.
