# Decisions

Architecture and process decisions, one per file, as [MADR 4.0](https://adr.github.io/madr/)
records: `NNNN-short-title.md`, numbered in order. Copy [`template.md`](template.md) to start
one. A superseded record stays, with its status set to `superseded by NNNN`.

| No. | Decision | Status |
|---|---|---|
| [0001](0001-webusb-mtp-from-npm.md) | Depend on webusb-mtp from npm | accepted |
| [0002](0002-lift-the-garmin-layer-as-it-is.md) | Lift the app's Garmin layer as it is, in three capabilities | accepted |
| [0003](0003-the-apps-marker-leaves-the-library.md) | The app's build marker leaves the library | accepted |
| [0004](0004-a-broken-failure-closes-the-device.md) | A broken failure after connecting closes the device | accepted |
| [0005](0005-lock-file-started-from-webusb-mtps.md) | The lock file started from webusb-mtp's | accepted |
| [0006](0006-how-lift-garmin-core-was-run.md) | How lift-garmin-core was run | accepted |
| [0007](0007-error-messages-keep-the-apps-wording.md) | Error messages keep the app's wording for now | accepted |
| [0008](0008-package-name-garmin-mtp.md) | The npm package is `garmin-mtp`, unscoped | accepted |
| [0009](0009-release-like-webusb-mtp.md) | Release with a copy of webusb-mtp's workflow, approved by the owner | accepted |
| [0010](0010-how-release-to-npm-was-run.md) | How release-to-npm was reviewed | accepted |
| [0011](0011-trusted-publisher-may-publish.md) | The trusted publisher may publish, not only stage | accepted |
| [0012](0012-over-long-name-refused-up-front.md) | An over-long file name is refused up front, as `name-too-long` | proposed |
| [0013](0013-how-refuse-over-long-names-was-run.md) | How refuse-over-long-names was run | accepted |
| [0014](0014-directory-read-in-one-read.md) | A map's directory is read in one read, sized by the IMG's own entry | accepted |
| [0015](0015-how-fewer-header-reads-was-run.md) | How fewer-header-reads was run | accepted |
| [0016](0016-update-sdd-to-0-4-4.md) | Update sdd from 0.3.4 to 0.4.4 | accepted |
| [0017](0017-long-directory-read-from-an-allowance.md) | A long map directory is read whole, from a 1 MiB allowance apart from the budget | accepted |
| [0018](0018-how-read-long-directories-was-run.md) | How read-long-directories was run | accepted |
| [0019](0019-send-map-from-a-byte-source.md) | `sendMap` sends from a byte array, a Blob or a reader | accepted |
| [0020](0020-invalid-size-refused-up-front.md) | A size no data phase can carry is refused up front, as `invalid-size` | accepted |
| [0021](0021-how-send-map-from-a-source-was-run.md) | How send-map-from-a-source was run, before its dependency was published | accepted |
