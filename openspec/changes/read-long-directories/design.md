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

- **A separate allowance, not a bigger budget.** The directory's declared bytes after the first
  entry (from the second entry to one entry past the own entry's size, the bytes the bulk reads
  ask for) form an allowance that only those directory reads spend. The header, the first entry
  (read before its size is known), entries past the declared end, the TYP header and the MPS body
  spend the budget as before. Unspent allowance is lost, so an own entry declaring 1 MiB over a
  short directory can't steer 1 MiB of reads at an MPS or TYP pointer. A map without an own entry,
  or with one declaring too much, is read exactly as before.
- **1 MiB limit on the declared directory** (2,048 entries after the own entry, about 150 tiles of 13 entries). A
  declared directory past it adds nothing rather than being cut to it: a size that large is either
  corrupt or a map too large for this to help, and reading 1 MiB of it would only cost time. The
  worst case per file is 1 MiB + 64 KiB.
- **Directory reads of at most 64 KiB.** Every 64 KiB read came back whole on the measured watch (ADR 0014);
  larger reads were never measured. A 13-tile map's directory takes 2 bulk reads. The MPS body
  stays one read of its size, within the budget (64 KiB by default), as now.
- **Exported `DIRECTORY_READ_LIMIT`**, as `HEADER_READ_BUDGET` is, so callers can document their cost.
- Rejected: raising `HEADER_READ_BUDGET` to 1 MiB (every unreadable or hostile file would cost
  1 MiB, and an MPS or TYP pointer could steer those bytes anywhere in the file); trusting the own
  entry's size with no limit (a hostile size could ask for gigabytes); reading only the end of the
  directory (the walk must see every entry for `GMP`).

## Risks / Trade-offs

- A large Garmin map with an own entry declaring up to 1 MiB of directory is now read whole: up to
  about 20 reads (16 for the directory, plus header, first entry, TYP header and MPS; about 2 s at
  the measured 100 ms a read) instead of about 4. Listing a watch with many
  such maps gets slower. Accepted: the classification needs the whole directory, and Garmin maps
  bigger than that are read as before.
- The "Budget runs out in the directory" scenario can no longer happen for a map with an own entry
  of at most 1 MiB; it now names a map without one, and its test moves onto one.
- A joined map of more than about 150 tiles is still classed protected. Accepted for now; the limit
  is one constant.

- When the budget runs out after an allowance was used, the reason still says "no family ID within
  the first 64 KB read", though more was read. Accepted: the 64 KB is the budget that ran out, and
  the reason's wording is pinned by existing scenarios.

## Open Questions

- Is 1 MiB the right limit? Assumption: yes, about 150 tiles; the owner can raise it.
