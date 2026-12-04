---
status: accepted
date: 2026-12-02
decision-makers: Claude; accepted by the owner (merged the change and released it as 0.2.0)
---
# A long map directory is read whole, from a 1 MiB allowance apart from the budget

## Context and Problem Statement

Header reading spent one 64 KiB budget on everything, the directory included. A map joined from
many tiles (mkgmap's `gmapsupp`) has about 13 directory entries per tile, so from about 10 tiles its
directory outruns 64 KiB. A map counts as made with mkgmap only when its whole directory was read,
so such a map was protected, and its map records (the marker) were never read: an app couldn't
recognise or delete its own map. (Corrected 2026-12-04: this record first said mkgmap writes the
`MAKEGMAP` MPS entry last. A two-tile join with mkgmap puts it first, after the IMG's own entry; the
bug holds either way.) Seen on a watch with a 13-tile, 66 MB joined map. The file is untrusted: how far may a read go?

## Evidence

- The IMG's own directory entry gives, in its size, the offset where the directory's entries end
  (ADR 0014; checked on mkgmap maps and a third-party map).
- Every 64 KiB read came back whole on the measured watch; larger reads were never measured
  (ADR 0014). One read costs about 100 ms whatever its size up to 64 KiB.

## Considered Options

- An allowance for the directory's declared bytes, apart from the budget, if they're at most 1 MiB.
- Raise `HEADER_READ_BUDGET` to 1 MiB.
- Trust the own entry's size with no limit.
- Cut an over-limit declared directory to the limit instead of giving it nothing.
- Share one pool: add the allowance to the budget.

## Decision Outcome

Chosen: "an allowance apart from the budget, at most 1 MiB", read in reads of at most 64 KiB.

- Raising the budget would let every unreadable or hostile file cost 1 MiB, and let TYP or MPS
  pointers steer those bytes anywhere in the file.
- No limit would let a hostile size ask for gigabytes.
- Cutting to the limit spends 1 MiB on a size that is either corrupt or a map too large to be read
  whole anyway; giving nothing reads such a file exactly as before.
- One shared pool would let unspent allowance (an own entry declaring 1 MiB over a three-entry
  directory) pay for a large MPS or TYP read (spec review round 1).
- 1 MiB is 2,048 entries after the own entry, about 150 tiles. The owner can change it: it is the
  one constant `DIRECTORY_READ_LIMIT`, exported.

The own entry still only sizes reads (ADR 0014 holds, extended rather than superseded).

### Consequences

- Good, because joined maps of up to about 150 tiles are read whole and classed as mkgmap or marked.
- Good, because the worst case per file is fixed: 1 MiB + 64 KiB, no read of the directory over
  64 KiB.
- Bad, because a large Garmin map whose own entry declares up to 1 MiB of directory is now read
  whole: up to about 20 reads (about 2 s) instead of about 4.
- Bad, because a joined map of more than about 150 tiles is still classed protected.
- Neutral: when the budget runs out after an allowance was used, the reason still names 64 KB.
