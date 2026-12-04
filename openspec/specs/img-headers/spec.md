# img-headers Specification

## Purpose
Read what a Garmin map file's headers say (family id, description, map records, how it was made)
through partial reads within a fixed budget, and decide from that whether a map may be deleted.

## Requirements

### Requirement: Headers are read within a budget
Header reading SHALL go through a caller's read-at function only, and SHALL read at most a budget
of bytes in total from a file, 64 KiB by default, wherever in the file they lie, plus a long
directory's allowance. A read from the budget that would pass it SHALL not be made.

#### Scenario: Huge directory
- **WHEN** a file's directory has 200 entries, the first with a name, and none is a TYP or MPS subfile
- **THEN** at most 64 KiB is read, the family id is unknown with a reason naming the 64 KB limit, and the directory is incomplete

### Requirement: Header reading never throws
When a file isn't a Garmin IMG file (no `DSKIMG` at `0x10`), has an implausible layout (block
size exponent outside 9 to 24, or a directory start before `0x200`), is shorter than a read, or a
read throws, header reading SHALL return a result saying why instead of throwing.

#### Scenario: Not an IMG file
- **WHEN** a 4,096-byte file of zeros is read
- **THEN** the family id is unknown, saying it isn't a Garmin IMG file, the description is empty and the directory is incomplete

#### Scenario: Impossible block size
- **WHEN** a map's block size exponent is 30
- **THEN** the family id is unknown, saying the layout or block size is implausible

#### Scenario: Truncated file
- **WHEN** only a map's first `0x300` bytes exist
- **THEN** the family id is unknown and the directory is incomplete

#### Scenario: Read throws
- **WHEN** the read-at function throws "device gone"
- **THEN** the family id is unknown with that reason

### Requirement: The family id comes from TYP, then MPS
The family id SHALL be the u16 at `0x2F` of a TYP subfile whose header says `GARMIN TYP`, else the
family id (the u16 after the product id) of the first map (`L`) or family (`F`) record of the first
MPS subfile, read within its first `0x200` bytes for the family id alone, else unknown with a
reason. Reading the family id alone SHALL try each TYP in turn; the header info only the first.
A TYP family found before the budget runs out SHALL be kept.

#### Scenario: mkgmap map
- **WHEN** an mkgmap map built with family id 4242 is read
- **THEN** its family id is 4242, from TYP

#### Scenario: No TYP subfile
- **WHEN** the same map's TYP directory entry gets another extension
- **THEN** its family id is 4242, from MPS

#### Scenario: First TYP isn't a Garmin TYP
- **WHEN** a map's first TYP subfile's header doesn't say `GARMIN TYP` and a second TYP's does, with family id 7
- **THEN** reading the family id alone gives 7, from TYP; the header info gives the MPS family id

#### Scenario: Budget runs out in the directory
- **WHEN** a map whose first directory entry has a name gets a budget just enough to reach the TYP subfile but not the end of the directory
- **THEN** the family id is still the TYP's

### Requirement: The header description is read
The header info SHALL give the IMG header's description: the 20 bytes at `0x49` followed by the
31 bytes at `0x65`, with NULs removed and trailing spaces trimmed, read even when the directory
outruns the budget.

#### Scenario: Map with a description
- **WHEN** a map built with description `Marked Map` is read with a budget of `0x200` bytes
- **THEN** its description is `Marked Map`

### Requirement: The header info says how the map was made
The header info SHALL give the area name of every map record in the first MPS subfile (the third
NUL-separated string after the record's 8 bytes of product, family and map number), whether
an MPS subfile is named `MAKEGMAP`, whether any subfile is `GMP`, and whether the whole directory
was read. When the map records can't all be read, the area names SHALL be empty.

#### Scenario: mkgmap map
- **WHEN** an mkgmap map whose one map record has area name `Area 42420002` is read
- **THEN** the area names are `Area 42420002`, the MPS is `MAKEGMAP`, there is no GMP and the directory is complete

#### Scenario: GMP subfile
- **WHEN** a map's directory has a `GMP` subfile
- **THEN** the header info says it has a GMP subfile

#### Scenario: No MPS subfile
- **WHEN** a map's MPS directory entry gets another extension
- **THEN** the area names are empty and the MPS isn't `MAKEGMAP`

### Requirement: A marker is matched on every map record
A map SHALL count as carrying a marker the caller names only when it has at least one map record
and every map record's area name equals that marker.

#### Scenario: Marked map
- **WHEN** a map whose one map record has area name `example.test` is checked for marker `example.test`
- **THEN** it carries the marker

#### Scenario: Marked and unmarked records
- **WHEN** a map's records have area names `example.test` and `Area 42420002`
- **THEN** it doesn't carry marker `example.test`

#### Scenario: No map records
- **WHEN** a map has no map records
- **THEN** it doesn't carry any marker

### Requirement: Maps are classified as made with mkgmap or protected
A map in `GARMIN` SHALL count as made with mkgmap when its whole directory was read, an MPS
subfile is named `MAKEGMAP`, it has no `GMP` subfile, and `GARMIN` holds no `.gma` file (any case,
not a folder) with its base name. Every other map SHALL count as protected. With a marker named,
a made-with-mkgmap map carrying it SHALL count as marked.

#### Scenario: Map made with mkgmap
- **WHEN** `trail.img` has `MAKEGMAP.MPS`, no GMP, a complete directory and no `trail.gma` beside it
- **THEN** it is made with mkgmap

#### Scenario: Same-name .gma file
- **WHEN** `D1234567A.img` is otherwise made with mkgmap and `GARMIN` holds `d1234567a.GMA`
- **THEN** it is protected; a folder named `D1234567A.gma` instead would not make it protected

#### Scenario: GMP, other MPS name or incomplete directory
- **WHEN** a map has a GMP subfile, or its MPS isn't named `MAKEGMAP`, or its directory wasn't read completely
- **THEN** it is protected, whether or not it carries a marker

#### Scenario: Marked map
- **WHEN** a map made with mkgmap carries marker `example.test`, and its origin is asked with that marker
- **THEN** it is marked; asked without a marker, it is made with mkgmap

### Requirement: The directory is read in few reads
When a map's first directory entry is the IMG's own (all 11 name bytes spaces; u32 size at `0x0C`
past the directory start, a multiple of 512), header reading SHALL read from the second entry to
one entry past that size in reads of 64 KiB, cut to whole entries the budget or allowance allows,
keeping budget for a TYP header. Otherwise it SHALL read one entry per read. Results SHALL equal
reading one entry per read, with the same budget and allowance, when the size is right.

#### Scenario: mkgmap map
- **WHEN** an mkgmap map with 7 directory entries, the first its own, is read for its header info
- **THEN** at most 5 reads are made, and the family id, area names, MPS name, GMP and directory completeness are as before

#### Scenario: Large directory with its own entry
- **WHEN** a map's own entry gives the offset where its 200 directory entries end, none is a TYP or MPS subfile, and the file goes on past the directory
- **THEN** at most 4 reads are made, none over 64 KiB, the directory is complete, and the family id is unknown, saying there is no TYP or MPS subfile

#### Scenario: No own entry
- **WHEN** a map's first directory entry has a name
- **THEN** the directory is read one entry per read, with the same results as before

#### Scenario: File cut short in the bulk read
- **WHEN** a map's file ends inside the bulk read, after its TYP entry
- **THEN** the family id is the TYP's and the directory is incomplete

#### Scenario: Entries past the own entry's size
- **WHEN** a directory entry for a `GMP` subfile sits one entry past the offset the own entry's size gives
- **THEN** it is still read: the header info says it has a GMP subfile

### Requirement: A long directory is read whole
When a map's first directory entry is the IMG's own and the bytes from its second entry to one
entry past its size are at most 1 MiB, header reading SHALL read those bytes from an allowance of
that size, apart from the budget: no other read SHALL use the allowance, and those bytes SHALL not
spend the budget. A declared directory over 1 MiB SHALL get no allowance.

#### Scenario: Joined map with many tiles
- **WHEN** a map's own entry declares a directory of 180 subfile entries (over 64 KiB) whose last two subfiles are a TYP with family id 7 and a `MAKEGMAP` MPS with every map record's area name `example.test`
- **THEN** the directory is complete, the family id is 7 from TYP both for the header info and for the family id alone, its origin asked with marker `example.test` is marked, and at most 64 KiB plus the declared directory is read

#### Scenario: Directory cut short
- **WHEN** the same map's file ends halfway through its directory
- **THEN** the directory is incomplete, the area names are empty and the map is protected

#### Scenario: Corrupt entry
- **WHEN** an entry halfway through the same map's directory doesn't start with 1
- **THEN** the walk ends there: the TYP and MPS after it aren't seen, the family id is unknown, the MPS isn't `MAKEGMAP` and the map is protected

#### Scenario: Directory of exactly 1 MiB
- **WHEN** the same map's own entry declares exactly 1 MiB after itself
- **THEN** it gets the allowance: the directory is complete and the map is marked

#### Scenario: Oversized declared directory
- **WHEN** the same map's own entry declares a size of 4 GiB less 512 bytes
- **THEN** at most 64 KiB is read, the directory is incomplete and the map is protected

#### Scenario: Allowance left over
- **WHEN** a map's own entry declares 1 MiB of directory, its second entry is a 100 KiB `MAKEGMAP` MPS and its third entry doesn't start with 1
- **THEN** the MPS isn't read with the unspent allowance: the area names are empty

### Requirement: No directory read asks for more than 64 KiB
Header reading SHALL ask the read-at function for at most 64 KiB in one read of the directory,
whatever the budget and allowance.

#### Scenario: Long directory
- **WHEN** a map's own entry declares a directory of 180 subfile entries
- **THEN** no directory read asks for more than 64 KiB
