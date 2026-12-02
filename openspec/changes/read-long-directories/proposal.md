## Why

A map's header info is read within a 64 KiB budget, and the directory walk shares it. A map joined
from many tiles (mkgmap's `gmapsupp` output) has about a dozen directory entries per tile, so from
about 10 tiles on its directory runs past 64 KiB. mkgmap writes the `MAKEGMAP` MPS entry at the end
of that directory, so it is never seen: the directory is incomplete, the map is classed protected,
and an app can't recognise or delete its own map. Seen on a watch with a 13-tile joined map.

## What Changes

- When the IMG's own directory entry declares where the directory ends, and that directory is at
  most 1 MiB, its bytes are read on top of the budget, so a long directory is read whole and the
  rest of the reads (TYP header, MPS) keep the caller's budget.
- A declared directory over 1 MiB adds nothing: such a file is read within the budget as now, so a
  corrupt or hostile size can't make the read huge.
- No single read asks for more than 64 KiB, the largest read measured on a watch.
- `DIRECTORY_READ_LIMIT` (1 MiB) is exported beside `HEADER_READ_BUDGET`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `img-headers`: new requirements "A long directory is read whole" (the allowance) and "No read
  asks for more than 64 KiB"; "Headers are read within a budget" names the allowance; "The
  directory is read in few reads" reads in 64 KiB reads, and its large-directory scenario now reads
  the whole directory.

## Impact

- `src/imgHeader.ts`, `test/imgHeader.test.ts`, `test/imgFixture.ts`, the README's read limit and
  `src/client.ts` comments. One new export; no signature changes.
- At most 1 MiB + 64 KiB is read per file instead of 64 KiB. A large Garmin map whose own entry
  declares up to 1 MiB of directory now costs up to 17 reads instead of about 4.
- Released afterwards through the existing release workflow, not part of this change.
