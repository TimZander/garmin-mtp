// Read a Garmin map's headers only. An .img is a small FAT-like filesystem: a 512-byte header,
// a directory of 512-byte entries, then subfiles stored in blocks. The family ID is in the TYP
// subfile's header (u16 at 0x2F) and in the MPS subfile's map records. Layout confirmed against
// maps built by mkgmap (test/fixtures) and a Garmin map's header.
//
// Everything is read through `readAt` (GetPartialObject on the watch, a slice in tests) within
// a fixed budget, so a multi-gigabyte Garmin map costs at most HEADER_READ_BUDGET bytes, plus a
// long directory's allowance of at most DIRECTORY_READ_LIMIT. Any surprise gives
// { unknown: reason }, never an exception: a failed check must not stop a send.

export const HEADER_READ_BUDGET = 64 * 1024

// The most directory, after the IMG's own entry, read from an allowance apart from the budget: a
// map joined from many tiles has about a dozen entries per tile, so its directory outruns the
// budget. 2,048 entries; a larger declared directory gets no allowance.
export const DIRECTORY_READ_LIMIT = 1024 * 1024

// The longest directory read asked for: the largest read measured whole on a watch.
const DIRECTORY_READ_LENGTH = 64 * 1024

export type ReadAt = (offset: number, length: number) => Promise<Uint8Array>

export type FamilyIdResult = { familyId: number; source: 'TYP' | 'MPS' } | { unknown: string }

const ENTRY_SIZE = 0x200
// Room kept in a bulk directory read for a TYP subfile's header, read when its entry is seen.
const TYP_HEADER_SIZE = 0x40

class BudgetSpent extends Error {}

function u16(b: Uint8Array, at: number): number {
  return b[at] | (b[at + 1] << 8)
}

function u32(b: Uint8Array, at: number): number {
  return (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] << 24)) >>> 0
}

function text(b: Uint8Array, from: number, length: number): string {
  return String.fromCharCode(...b.subarray(from, from + length))
}

// Reads at offsets within a budget: a read that would pass it is not made (BudgetSpent). A long
// directory's reads come from a separate allowance instead, which no other read can use.
class Budgeted {
  spent = 0
  allowance = 0
  constructor(
    private readonly readAt: ReadAt,
    readonly budget: number,
  ) {}

  get left(): number {
    return this.budget - this.spent
  }

  async read(offset: number, length: number): Promise<Uint8Array> {
    const bytes = await this.readUpTo(offset, length)
    if (bytes.length < length) throw new Error(`short read at ${offset} (${bytes.length} of ${length} bytes)`)
    return bytes
  }

  // As read, but bytes that come back short are returned as they are.
  async readUpTo(offset: number, length: number): Promise<Uint8Array> {
    if (this.spent + length > this.budget) throw new BudgetSpent()
    this.spent += length
    return this.readAt(offset, length)
  }

  // As readUpTo, from the allowance.
  async readAllowed(offset: number, length: number): Promise<Uint8Array> {
    if (length > this.allowance) throw new BudgetSpent()
    this.allowance -= length
    return this.readAt(offset, length)
  }
}

// The directory's entries in order, until one doesn't start with 1 (the walk's end). When the
// first entry is the IMG's own (blank name, a size past the directory start, in whole entries), the
// entries after it up to one past that size are asked for in reads of at most 64 KiB. When those
// bytes are at most DIRECTORY_READ_LIMIT they come from an allowance of that size; otherwise from
// the budget, cut to whole entries, keeping `reserve()` bytes free. The own entry only sizes reads:
// the walk still ends at the first entry that doesn't start with 1, one entry per read past it.
async function* directoryEntries(io: Budgeted, start: number, reserve: () => number): AsyncGenerator<Uint8Array> {
  const first = await io.read(start, ENTRY_SIZE)
  if (first[0] !== 1) return
  const size = u32(first, 0x0c)
  const own = text(first, 1, 11) === ' '.repeat(11) && size > start && size % ENTRY_SIZE === 0
  const until = own ? size + ENTRY_SIZE : 0
  const declared = until - (start + ENTRY_SIZE)
  if (own && declared <= DIRECTORY_READ_LIMIT) io.allowance = declared
  yield first
  let chunk = new Uint8Array(0)
  let chunkAt = 0
  for (let offset = start + ENTRY_SIZE; ; offset += ENTRY_SIZE) {
    if (offset + ENTRY_SIZE > chunkAt + chunk.length) {
      let length: number
      if (offset < until && io.allowance > 0) {
        // Within the declared directory, from the allowance (which covers it exactly).
        length = Math.min(until - offset, io.allowance, DIRECTORY_READ_LENGTH)
        chunk = await io.readAllowed(offset, length)
      } else {
        const room = Math.floor((io.left - reserve()) / ENTRY_SIZE) * ENTRY_SIZE
        length = Math.max(ENTRY_SIZE, Math.min(until - offset, room, DIRECTORY_READ_LENGTH))
        // A bulk read that comes back short gives the entries it holds before the short read fails.
        chunk = length > ENTRY_SIZE ? await io.readUpTo(offset, length) : await io.read(offset, length)
      }
      chunkAt = offset
      if (chunk.length < ENTRY_SIZE) throw new Error(`short read at ${offset} (${chunk.length} of ${length} bytes)`)
    }
    const entry = chunk.subarray(offset - chunkAt, offset - chunkAt + ENTRY_SIZE)
    if (entry[0] !== 1) return
    yield entry
  }
}

export async function readImgFamilyId(readAt: ReadAt, budget = HEADER_READ_BUDGET): Promise<FamilyIdResult> {
  const io = new Budgeted(readAt, budget)
  const read = (offset: number, length: number) => io.read(offset, length)

  try {
    const header = await read(0, 0x200)
    if (text(header, 0x10, 6) !== 'DSKIMG') return { unknown: 'not a Garmin IMG file (no DSKIMG header)' }
    const exponent = header[0x61] + header[0x62]
    if (exponent < 9 || exponent > 24) return { unknown: `implausible block size 2^${exponent}` }
    const blockSize = 2 ** exponent
    const directoryStart = header[0x40] * 0x200
    if (directoryStart < 0x200) return { unknown: 'implausible directory start' }

    // Walk the directory until its entries stop; remember the first MPS, stop at the first TYP.
    let mpsBlock: number | undefined
    for await (const entry of directoryEntries(io, directoryStart, () => TYP_HEADER_SIZE)) {
      const ext = text(entry, 9, 3)
      const part = u16(entry, 0x10)
      const firstBlock = u16(entry, 0x20)
      if (part !== 0 || firstBlock === 0xffff) continue
      if (ext === 'TYP') {
        const typ = await read(firstBlock * blockSize, 0x40)
        if (text(typ, 2, 10) === 'GARMIN TYP') return { familyId: u16(typ, 0x2f), source: 'TYP' }
      } else if (ext === 'MPS' && mpsBlock === undefined) {
        mpsBlock = firstBlock
      }
    }

    if (mpsBlock !== undefined) {
      const mps = await read(mpsBlock * blockSize, 0x200)
      // Records: type byte, u16 length, body. 'L' (map) and 'F' (family) bodies start with
      // u16 product ID, u16 family ID.
      for (let at = 0; at + 7 <= mps.length; ) {
        const type = mps[at]
        const length = u16(mps, at + 1)
        if (type === 0 || length === 0) break
        if (type === 0x4c || type === 0x46) return { familyId: u16(mps, at + 5), source: 'MPS' }
        at += 3 + length
      }
    }
    return { unknown: 'no TYP or MPS subfile with a family ID' }
  } catch (e) {
    if (e instanceof BudgetSpent) return { unknown: `no family ID within the first ${budget / 1024} KB read` }
    return { unknown: e instanceof Error ? e.message : String(e) }
  }
}

// A map's header info, read in one directory walk within the same budget: the family ID (TYP
// first, then MPS, as readImgFamilyId), the area name of every MPS map record ('L'), whether an
// MPS subfile is named MAKEGMAP (mkgmap's own name), whether any subfile is GMP (Garmin's NT
// format), and whether the whole directory was read. Never throws: anything unreadable leaves the
// directory incomplete.
export interface ImgInfo {
  family: FamilyIdResult
  mapAreas: string[]
  // The IMG header's description (0x49, 20 bytes + 0x65, 31 bytes): the name a watch lists the
  // map under. mkgmap writes --description here; Garmin pads its product names.
  description: string
  mkgmapMps: boolean
  hasGmp: boolean
  directoryComplete: boolean
}

// Whether a map carries a marker the caller names: at least one map record, and every one has
// the marker as its area name.
export function carriesMarker(info: ImgInfo, marker: string): boolean {
  return info.mapAreas.length > 0 && info.mapAreas.every((area) => area === marker)
}

export async function readImgInfo(readAt: ReadAt, budget = HEADER_READ_BUDGET): Promise<ImgInfo> {
  const info: ImgInfo = { family: { unknown: 'not read' }, mapAreas: [], description: '', mkgmapMps: false, hasGmp: false, directoryComplete: false }
  const io = new Budgeted(readAt, budget)
  const read = (offset: number, length: number) => io.read(offset, length)
  const reason = (e: unknown) =>
    e instanceof BudgetSpent ? `no family ID within the first ${budget / 1024} KB read` : e instanceof Error ? e.message : String(e)

  let blockSize: number
  let typBlock: number | undefined
  let mps: { block: number; size: number } | undefined
  try {
    const header = await read(0, 0x200)
    if (text(header, 0x10, 6) !== 'DSKIMG') {
      info.family = { unknown: 'not a Garmin IMG file (no DSKIMG header)' }
      return info
    }
    // Both parts are padded (mkgmap: spaces); a short name sits whole in the first.
    info.description = (text(header, 0x49, 20) + text(header, 0x65, 31)).replace(/\0/g, '').replace(/ +$/, '')
    const exponent = header[0x61] + header[0x62]
    const directoryStart = header[0x40] * 0x200
    if (exponent < 9 || exponent > 24 || directoryStart < 0x200) {
      info.family = { unknown: 'implausible IMG layout' }
      return info
    }
    blockSize = 2 ** exponent
    for await (const entry of directoryEntries(io, directoryStart, () => (typBlock === undefined ? TYP_HEADER_SIZE : 0))) {
      const name = text(entry, 1, 8).trim()
      const ext = text(entry, 9, 3)
      if (ext === 'GMP') info.hasGmp = true
      if (u16(entry, 0x10) !== 0 || u16(entry, 0x20) === 0xffff) continue
      if (ext === 'TYP' && typBlock === undefined) {
        // Read the TYP family at once, as readImgFamilyId does, so a directory that outruns the
        // budget later still gives it.
        typBlock = u16(entry, 0x20)
        const typ = await read(typBlock * blockSize, 0x40)
        if (text(typ, 2, 10) === 'GARMIN TYP') info.family = { familyId: u16(typ, 0x2f), source: 'TYP' }
      }
      if (ext === 'MPS') {
        if (name === 'MAKEGMAP') info.mkgmapMps = true
        mps ??= { block: u16(entry, 0x20), size: entry[0x0c] | (entry[0x0d] << 8) | (entry[0x0e] << 16) }
      }
    }
    info.directoryComplete = true
  } catch (e) {
    if (!('familyId' in info.family)) info.family = { unknown: reason(e) }
    return info
  }

  try {
    if (mps) {
      const body = await read(mps.block * blockSize, mps.size)
      for (let at = 0; at + 3 <= body.length; ) {
        const type = body[at]
        const length = u16(body, at + 1)
        if (type === 0 || length === 0) break
        const rec = body.subarray(at + 3, at + 3 + length)
        if (type === 0x4c) {
          // Product, family, map number (8 bytes), then series name, description and area name.
          info.mapAreas.push(text(rec, 8, rec.length - 8).split('\0')[2] ?? '')
          if (!('familyId' in info.family)) info.family = { familyId: u16(rec, 2), source: 'MPS' }
        } else if (type === 0x46 && !('familyId' in info.family)) {
          info.family = { familyId: u16(rec, 2), source: 'MPS' }
        }
        at += 3 + length
      }
    }
  } catch (e) {
    // Map records that can't all be read can't prove the marker. (The body is read whole, so
    // today nothing has been pushed yet; this keeps the rule if the read is ever split.)
    info.mapAreas = []
    if (!('familyId' in info.family)) info.family = { unknown: reason(e) }
  }
  if (!('familyId' in info.family) && info.family.unknown === 'not read') {
    info.family = { unknown: 'no TYP or MPS subfile with a family ID' }
  }
  return info
}
