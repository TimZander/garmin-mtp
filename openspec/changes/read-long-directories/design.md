## Context

See proposal.md. In mkgmap's maps the IMG's own directory entry (blank name, ADR 0014) gives, in its
size, the offset where the directory's entries end. The walk already uses it to size a bulk read,
but the bulk read is cut to the 64 KiB budget shared by every header read.

A joined map's directory: per tile, a TRE, RGN, LBL, NET, NOD, DEM and similar subfiles, several of
them over more than one entry (part numbers), about 13 entries a tile; then the TYP, MDR and the
`MAKEGMAP` MPS. 13 tiles take about 170 entries, 85 KiB.

## Goals / Non-Goals

**Goals:** a joined map of up to about 150 tiles is read whole and classed as an mkgmap (or marked)
map; a corrupt or hostile file still costs a small, fixed maximum.

**Non-Goals:** fewer reads for other maps; reading MPS bodies in parts; trusting the own entry's
size to end the walk (ADR 0014 still holds: it only sizes reads).

## Decisions

- **An allowance on top of the budget, not a bigger budget.** The directory's declared bytes (from
  its start to one entry past the own entry's size, the bytes the walk reads) are added to the
  budget. So the TYP header and the MPS body keep what they had, and a map without an own entry, or
  with one declaring too much, is read exactly as before.
- **1 MiB limit on the declared directory** (2,048 entries, about 150 tiles of 13 entries). A
  declared directory past it adds nothing rather than being cut to it: a size that large is either
  corrupt or a map too large for this to help, and reading 1 MiB of it would only cost time. The
  worst case per file is 1 MiB + 64 KiB.
- **Reads of at most 64 KiB.** Every 64 KiB read came back whole on the measured watch (ADR 0014);
  larger reads were never measured. A 13-tile map's directory takes 2 bulk reads.
- **Exported `DIRECTORY_READ_LIMIT`**, as `HEADER_READ_BUDGET` is, so callers can document their cost.
- Rejected: raising `HEADER_READ_BUDGET` to 1 MiB (every unreadable or hostile file would cost
  1 MiB, and an MPS or TYP pointer could steer those bytes anywhere in the file); trusting the own
  entry's size with no limit (a hostile size could ask for gigabytes); reading only the end of the
  directory (the walk must see every entry for `GMP`).

## Risks / Trade-offs

- A large Garmin map with an own entry declaring up to 1 MiB of directory is now read whole: up to
  17 reads (about 1.7 s at the measured 100 ms a read) instead of about 4. Listing a watch with many
  such maps gets slower. Accepted: the classification needs the whole directory, and Garmin maps
  bigger than that are read as before.
- A joined map of more than about 150 tiles is still classed protected. Accepted for now; the limit
  is one constant.

## Open Questions

- Is 1 MiB the right limit? Assumption: yes, about 150 tiles; the owner can raise it.
