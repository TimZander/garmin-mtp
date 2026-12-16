## Context

`webusb-mtp` 0.2.0 adds `ByteSource = Uint8Array | Blob | ByteReader` to `sendObject`, reads it one
chunk at a time, and gives `onDataWritten` the payload's size as a third argument (with an empty
payload for a `Blob` or reader).

## Decisions

1. **Re-use `webusb-mtp`'s types.** `sendMap(conn, fileName, source: ByteSource, …)`; the type is
   imported from `webusb-mtp`, not redefined, so both libraries take the same sources.
2. **The size comes from the source once.** `objectCompressedSize` is the byte array's length or
   the `Blob`'s or reader's `size`, read once before the announcement; the read-back check and its
   message use that same number.
3. **The source is told apart by shape**, as in `webusb-mtp` (a `Uint8Array` tag, else `size`), so
   an array from another realm works.
4. **The log uses the reported size.** "The watch accepted all N bytes" takes N from
   `onDataWritten`'s `size`, since its payload is empty for a streamed send.
5. **A failing source is `broken`.** `webusb-mtp` breaks the session and closes the device on a
   source error; `sendMap` already maps any non-response, non-timeout failure after the
   announcement to `broken` with `partialFile`, so nothing new is needed but a test.

## Open questions

1. **Version.** *Assumption:* 0.3.0 (additive), released by the owner after `webusb-mtp` 0.2.0.

## Risks

- CI can't pass until `webusb-mtp` 0.2.0 is published: the lock needs its registry entry.
- A source larger than an MTP size field (4 GiB) isn't refused by `sendMap` before announcing; it
  fails at SendObject as before for any oversized file. Out of scope: maps are far smaller.
