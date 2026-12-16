## 1. Tests first

- [x] 1.1 `sendMap` from a `Blob` and from a reader: bytes on the watch, name, size, dates, progress to 1, result
- [x] 1.2 The send's diagnostics for a `Blob`: "accepted all N bytes" with the real size
- [x] 1.3 A reader that throws and a `Blob` that becomes unreadable mid-send: kind `broken`, partial file, device closed; a reader that stalls: kind `timeout`, partial file, device closed
- [x] 1.3a An impossible size (too large, negative): kind `invalid-size`, nothing sent, no progress, not partial, connection usable
- [x] 1.4 See them fail before the code (against `webusb-mtp` 0.2.0)

## 2. Code

- [x] 2.1 `sendMap` takes a `ByteSource`; size from the source, checked before the announcement (`invalid-size`); log line from the reported size
- [x] 2.2 `webusb-mtp` `^0.2.0`; README (sources, `invalid-size`, leave a sent array and a reader's `size` unchanged until the send resolves); version 0.3.0
- [x] 2.3 Type check, tests and build pass

## 3. Review and records

- [x] 3.1 Spec review, 1 round (no blocker; I1, I2, A1, C1, C2 fixed through the spec)
- [x] 3.2 Conformance review, 1 round (M1, M2, S1 fixed; the new size tests seen to fail under their mutations)
- [x] 3.3 ADRs 0019–0021 and a lesson
- [x] 3.4 Update the lock once `webusb-mtp` 0.2.0 is on npm (integrity checked against the release log)
