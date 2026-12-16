## 1. Tests first

- [ ] 1.1 `sendMap` from a `Blob` and from a reader: bytes on the watch, name, size, dates, progress to 1, result
- [ ] 1.2 The send's diagnostics for a `Blob`: "accepted all N bytes" with the real size
- [ ] 1.3 A reader that throws mid-send: kind `broken`, partial file, device closed
- [ ] 1.4 See them fail before the code (against `webusb-mtp` 0.2.0)

## 2. Code

- [ ] 2.1 `sendMap` takes a `ByteSource`; size from the source; log line from the reported size
- [ ] 2.2 `webusb-mtp` `^0.2.0`; README; version 0.3.0
- [ ] 2.3 Type check, tests and build pass

## 3. Review and records

- [ ] 3.1 Spec review
- [ ] 3.2 Conformance review
- [ ] 3.3 ADRs and lessons
- [ ] 3.4 Update the lock once `webusb-mtp` 0.2.0 is on npm
