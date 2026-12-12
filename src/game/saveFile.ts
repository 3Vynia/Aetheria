import { seal, open, isSealed, sealBytes, openBytes } from './vault.ts'
import { reviewSave } from './plausibility.ts'
import { tidyImported } from './importGuard.js'

/*
  How a save is admitted into the game.
  - Sealed saves (vault.ts) are opened and not judged: they are taken as written by the game. Their texts
    are still tidied when they come from outside (importGuard.js).
  - Plain JSON from the player's own browser (slots and backups from before sealing) is sealed as it is:
    no player's game is ever judged, blocked or lost by the change.
  - Plain JSON brought in from outside (old files and codes, or anything written by hand or by a
    chatbot) goes through the review of plausibility.ts and keeps the verdict, inside its seal.
  The verdict lives in save.integrity: { status: 'sealed' | 'reviewed' | 'altered' | 'creator', ... }
*/

// A plain save from this player's own browser (a slot or backup from before sealing, or one written by
// an older version still open in another tab) is theirs: it is sealed as it is, never judged. It keeps
// an earlier "altered" mark, but cannot make itself a creator save
// A save is whatever the game wrote
type Save = any
export type Integrity =
  | { status: 'sealed', adopted: number }
  | { status: 'reviewed', at: number }
  | { status: 'altered', at: number, reasons?: string[] }
  | { status: 'creator', at: number }

export function adoptPlain(s: Save): Save {
  if (!s || typeof s !== 'object') throw new Error('Invalid save')
  s.integrity = s.integrity?.status === 'altered' ? s.integrity : { status: 'sealed', adopted: Date.now() }
  return s
}

// A plain save brought in from outside (an old .json file or code) goes through the review, and keeps
// the verdict, inside its seal, from then on. It is always taken in: at worst it is marked as altered
export function admitImported(s: Save): Save {
  if (!s || typeof s !== 'object') throw new Error('Invalid save')
  tidyImported(s)
  const before = s.integrity?.status === 'altered' ? s.integrity : null
  const review = reviewSave(s)
  s.integrity = before || (review.ok
    ? { status: 'reviewed', at: Date.now() }
    : { status: 'altered', at: Date.now(), reasons: review.reasons.slice(0, 6) })
  return s
}

// A save as the browser keeps it (slots, backups), sealed or, from older versions, plain. `imported`
// marks text the player brought in from outside
export function readSave(raw: string, { imported = false } = {}): Save {
  if (isSealed(raw)) return imported ? tidyImported(open(raw)) : open(raw)
  const s = JSON.parse(raw)
  return imported ? admitImported(s) : adoptPlain(s)
}
export const writeSave = (obj: Save): string => seal(obj)

/* Files and transfer codes are compressed before sealing, so links stay short */
const pipe = async (bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> => new Uint8Array(await new Response(new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(stream)).arrayBuffer())
export async function sealForTransfer(obj: Save): Promise<string> {
  return sealBytes(await pipe(new TextEncoder().encode(JSON.stringify(obj)), new CompressionStream('deflate-raw')))
}
export async function openTransfer(str: string): Promise<Save> {
  const bytes = openBytes(str)
  // Saves sealed by the browser store are plain JSON inside; transfers are deflated
  const json = bytes[0] === 0x7b ? bytes : await pipe(bytes, new DecompressionStream('deflate-raw'))
  return JSON.parse(new TextDecoder().decode(json))
}
