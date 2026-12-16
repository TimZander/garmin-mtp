## MODIFIED Requirements

### Requirement: A file is sent into GARMIN and verified
Sending SHALL take the file as a byte array, a `Blob` or a reader (as `webusb-mtp`'s SendObject
does), announce it in `GARMIN` under the given name, with its size and the given time as created and
modified date (`YYYYMMDDThhmmss`, local), send its bytes reporting progress from 0 to 1, read the new
object's info back, and return it only when its name and size match.

#### Scenario: Sent and verified
- **WHEN** a 150,000-byte file is sent as `trail.img` at 25 October 2026, 17:30:05 local time
- **THEN** the watch holds those bytes as `trail.img` in `GARMIN`, its dates are `20261025T173005`, the last progress is 1, and the result names `trail.img` with 150,000 bytes

#### Scenario: Sent from a Blob
- **WHEN** a 150,000-byte `Blob` is sent as `trail.img`
- **THEN** it is announced with 150,000 bytes, the watch holds those bytes as `trail.img`, the last progress is 1, and the result names `trail.img` with 150,000 bytes

#### Scenario: Sent from a reader
- **WHEN** a reader of 150,000 bytes is sent as `trail.img`
- **THEN** it is announced with 150,000 bytes, the watch holds those bytes, and the result names `trail.img` with 150,000 bytes

#### Scenario: Name read back differs
- **WHEN** after sending `trail.img` the watch reports the file as `TRAIL.IMG`
- **THEN** sending fails with kind `mismatch`, marked as possibly leaving a partial file

#### Scenario: Size read back differs
- **WHEN** after a 1,000-byte send the watch reports the file with 999 bytes
- **THEN** sending fails with kind `mismatch` and a message giving both sizes, marked as possibly leaving a partial file

### Requirement: A failed send says whether a partial file may be left
A send refused before its announcement, or refused at its announcement, SHALL be marked as leaving
no file. A failure after the announcement was answered, or an announcement that timed out or
broke, SHALL be marked as possibly leaving a partial file.

#### Scenario: Name refused before the announcement
- **WHEN** sending fails with kind `name-too-long`
- **THEN** the error is not marked as leaving a partial file

#### Scenario: Announcement refused
- **WHEN** SendObjectInfo is answered `0x200C` after the watch accepted its file information
- **THEN** sending fails with kind `response`, not marked as leaving a partial file, and the session isn't broken

#### Scenario: Transfer breaks
- **WHEN** the USB transfer throws during SendObject
- **THEN** sending fails with kind `broken`, marked as possibly leaving a partial file, and the device is closed

#### Scenario: The source fails
- **WHEN** a reader's read rejects during SendObject
- **THEN** sending fails with kind `broken`, marked as possibly leaving a partial file, and the device is closed

#### Scenario: Send stalls
- **WHEN** the watch stops taking data partway through SendObject for longer than the timeout
- **THEN** sending fails with kind `timeout`, marked as possibly leaving a partial file, and the device is closed

#### Scenario: Announcement gets no answer
- **WHEN** the watch doesn't answer SendObjectInfo within the write timeout
- **THEN** sending fails with kind `timeout`, marked as possibly leaving a partial file

### Requirement: Connecting and sending log their steps
The log SHALL also get, as diagnostics: each USB setup step; why connecting failed; a refused
name, with its length and the limit; the model, when GetDeviceInfo answers; the `GARMIN` folder,
with its object count and free space; each send's announcement; the file information sent, as hex;
what the watch accepted; the name and size read back; and `webusb-mtp`'s notes (an early answer,
and the device's status and the cancel after a write gets no answer).

#### Scenario: A write gets no answer
- **WHEN** the watch doesn't answer SendObjectInfo within the write timeout
- **THEN** before the timeout is reported, the log has the device's MTP status and the cancel request

#### Scenario: A send's diagnostics
- **WHEN** a 10-byte file `a.img` is sent
- **THEN** the log has a line announcing `a.img`, a hex dump of the file information, a line that the watch accepted all 10 bytes, and `Read back: a.img, 10 bytes`

#### Scenario: A Blob send's diagnostics
- **WHEN** a 10-byte `Blob` is sent as `a.img`
- **THEN** the log has a line that the watch accepted all 10 bytes

#### Scenario: A refused name's diagnostics
- **WHEN** a file named with 255 UTF-16 units is sent
- **THEN** the log has an error line giving 255 and 254
