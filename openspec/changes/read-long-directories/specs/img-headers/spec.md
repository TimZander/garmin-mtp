## ADDED Requirements

### Requirement: A long directory is read whole
When a map's first directory entry is the IMG's own and the bytes from the directory start to one
entry past its size are at most 1 MiB, header reading SHALL read those bytes in addition to the
budget, so a directory longer than the budget is read whole and the other header reads keep the
budget. A declared directory over 1 MiB SHALL add nothing to the budget.

#### Scenario: Joined map with many tiles
- **WHEN** a map's own entry declares a directory of 180 entries (over 64 KiB) whose last subfile is a `MAKEGMAP` MPS with every map record's area name `example.test`
- **THEN** the directory is complete, the MPS is `MAKEGMAP`, its origin asked with marker `example.test` is marked, and at most 64 KiB plus the declared directory is read

#### Scenario: Directory cut short
- **WHEN** the same map's file ends halfway through its directory
- **THEN** the directory is incomplete, the area names are empty and the map is protected

#### Scenario: Corrupt entry
- **WHEN** an entry halfway through the same map's directory doesn't start with 1
- **THEN** the walk ends there, the MPS isn't `MAKEGMAP` and the map is protected

#### Scenario: Oversized declared directory
- **WHEN** the same map's own entry declares a size of 4 GiB less 512 bytes
- **THEN** at most 64 KiB is read, the directory is incomplete and the family id is unknown with a reason naming the 64 KB limit

### Requirement: No read asks for more than 64 KiB
Header reading SHALL ask the read-at function for at most 64 KiB in one read, whatever the budget.

#### Scenario: Long directory
- **WHEN** a map's own entry declares a directory of 180 entries
- **THEN** no read asks for more than 64 KiB

## MODIFIED Requirements

### Requirement: Headers are read within a budget
Header reading SHALL go through a caller's read-at function only, and SHALL read at most a budget
of bytes in total from a file, 64 KiB by default, wherever in the file they lie, plus a long
directory's allowance. A read that would pass the budget SHALL not be made.

#### Scenario: Huge directory
- **WHEN** a file's directory has 200 entries, the first with a name, and none is a TYP or MPS subfile
- **THEN** at most 64 KiB is read, the family id is unknown with a reason naming the 64 KB limit, and the directory is incomplete

### Requirement: The directory is read in few reads
When a map's first directory entry is the IMG's own (all 11 name bytes spaces; u32 size at `0x0C`
past the directory start, a multiple of 512), header reading SHALL ask for everything from the
second entry to one entry past that size in reads of 64 KiB, cut to whole entries the budget allows
while keeping room for a TYP header until one is read. Otherwise it SHALL read one entry per read.
The results SHALL be those of reading one entry per read whenever the own entry's size is right.

#### Scenario: mkgmap map
- **WHEN** an mkgmap map with 7 directory entries, the first its own, is read for its header info
- **THEN** at most 5 reads are made, and the family id, area names, MPS name, GMP and directory completeness are as before

#### Scenario: Large directory with its own entry
- **WHEN** a map's own entry says its directory holds 200 entries and none is a TYP or MPS subfile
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
