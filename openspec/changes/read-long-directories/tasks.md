## 1. Tests first

- [x] 1.1 Tests in `test/imgHeader.test.ts` for the new and changed scenarios, citing the requirement: a joined map whose directory runs past 64 KiB with the marker in its MPS is read whole and marked; a directory cut short, a corrupt entry and an oversized declared size stay protected within 64 KiB; unspent allowance isn't used for the MPS; no directory read over 64 KiB; the family id alone reads past 64 KiB too; "Budget runs out in the directory" moved onto a map without an own entry; "Large directory with its own entry" rewritten (its fixture gives the last entry's offset and goes on past the directory)
- [x] 1.2 See them fail against the current walk (the joined map and the 200-entry directory failed; the bound tests passed already, as guards; a shared-pool mutation fails the leftover-allowance test)

## 2. Code

- [x] 2.1 The directory allowance and the 64 KiB read limit in `src/imgHeader.ts`; `DIRECTORY_READ_LIMIT` exported
- [x] 2.2 README and `src/client.ts` comments name the new limit
- [x] 2.3 Type check, tests and build pass

## 3. Review and records

- [x] 3.1 Spec review (2 rounds: 1 blocker in round 1, none in round 2)
- [x] 3.2 Conformance review (conforms, 5 gaps fixed through the spec, then the tests)
- [x] 3.3 ADRs: the directory allowance (extends ADR 0014, which still holds: the own entry only sizes reads; not superseded); how the change was run
