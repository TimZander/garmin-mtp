## Why

`sendMap` takes the whole file as one `Uint8Array`, so a caller that holds a map as a `Blob` must
first copy it into memory, and the send then held it again (issue #20). For a map of a few hundred
MB that can fail on a phone mid-transfer. `webusb-mtp` 0.2.0 streams a data phase from a `Blob` or
a reader, one 64 KiB chunk at a time (`webusb-mtp` issue #10).

## What Changes

- `sendMap` accepts `Uint8Array | Blob | ByteReader` (the reader type from `webusb-mtp`). It
  announces the source's size as the object's size and passes the source down to SendObject.
- The read-back check compares against the same size, as before.
- A source that fails to read fails the send as `broken`, marked as possibly leaving a partial
  file, like a USB transfer that throws.
- The "accepted all N bytes" log line takes N from the size `webusb-mtp` reports, so it is right
  for every source.
- A size no MTP data phase can state (negative, fractional, over 4,294,967,283) is refused before
  anything is sent, with a new error kind `invalid-size`, leaving the connection usable.
- Depends on `webusb-mtp` `^0.2.0`. `Uint8Array` callers' code keeps compiling and working, with one
  new rule from `webusb-mtp` 0.2.0: the array is no longer copied, so it must stay unchanged until
  the send resolves. Version 0.3.0.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `garmin-folder`: sending takes a `Blob` or a reader as well as bytes; a failing source is a broken
  transfer.

## Impact

`src/client.ts`, `test/client.test.ts`, README, `package.json` / `package-lock.json` (webusb-mtp
0.2.0, version 0.3.0). The lock can only be updated once `webusb-mtp` 0.2.0 is on npm.
