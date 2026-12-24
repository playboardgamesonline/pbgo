import { chachaBlock } from "./chacha"

/**
 * Seeded random numbers. Everything an engine draws comes from a `Rng` built from the game seed, so that the same seed and the
 * same actions replay the same game: never `Math.random` or `Date.now` in an engine (`randomSeed` is the one exception, see it).
 */

/** A stream of numbers in [0, 1). */
export type Rng = () => number

/**
 * What a stream starts from. The server gives a game a *secret* seed, 64 hexadecimal characters (`randomSeed`): its numbers are those of ChaCha20, and what
 * a player sees of them tells nothing of the others. A *number* is for what is made up, a test or a table to try a board on: it is short to write and to
 * pin, and it hides nothing.
 */
export type Seed = string | number

/** The position of a stream, as `save()` gives it: plain data to keep in the state (a string for a secret seed, a number for a numeric one), and as secret as the seed. */
export type RngPosition = string | number

/**
 * A stream that knows where it is. Keep `save()` in the state and `restoreRng` it in the next `apply` to carry on
 * from the same point, so that a game keeps drawing deterministically after its setup.
 */
export type SaveableRng = Rng & { save: () => RngPosition }

/** A secret seed is a key of ChaCha20: 256 bits, written in hexadecimal. */
const SECRET = /^[0-9a-f]{64}$/
/** A position of a secret stream: its key, and how many numbers were drawn. */
const SECRET_POSITION = /^([0-9a-f]{64}):(0|[1-9]\d{0,9})$/

const KEY_WORDS = 8
const BLOCK_WORDS = 16

/** The words of a key, little-endian as in RFC 8439. */
function keyOf(secret: string): Uint32Array {
  const view = new DataView(new ArrayBuffer(KEY_WORDS * 4))
  for (let i = 0; i < KEY_WORDS * 4; i++) view.setUint8(i, Number.parseInt(secret.slice(i * 2, i * 2 + 2), 16))
  return Uint32Array.from({ length: KEY_WORDS }, (_, i) => view.getUint32(i * 4, true))
}

/** `keyOf` the other way: the first words of `words`, as a secret seed. */
function secretOf(words: Uint32Array): string {
  const view = new DataView(new ArrayBuffer(KEY_WORDS * 4))
  for (let i = 0; i < KEY_WORDS; i++) view.setUint32(i * 4, words[i]!, true)
  return Array.from({ length: KEY_WORDS * 4 }, (_, i) => view.getUint8(i).toString(16).padStart(2, "0")).join("")
}

/** The nonces keep apart what one key is used for: the numbers of its stream, and the keys of its side streams. */
const DRAWS = 0
const SIDE = 1

function secretRng(secret: string, drawn: number): SaveableRng {
  const key = keyOf(secret)
  let count = drawn
  let block = -1
  let words: Uint32Array = new Uint32Array(0)
  const rng = () => {
    const at = Math.floor(count / BLOCK_WORDS)
    if (at !== block) {
      block = at
      words = chachaBlock(key, at, [DRAWS, 0, 0])
    }
    return words[count++ % BLOCK_WORDS]! / 2 ** 32
  }
  return Object.assign(rng, { save: () => `${secret}:${count}` })
}

/** mulberry32, the stream of a numeric seed: only its low 32 bits count. */
function numericRng(seed: number): SaveableRng {
  let a = seed >>> 0
  const rng = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return Object.assign(rng, { save: () => a })
}

/** A seeded stream. Throws a `RangeError` for a string that is not a secret seed. */
export function createSaveableRng(seed: Seed): SaveableRng {
  if (typeof seed === "number") return numericRng(seed)
  if (!SECRET.test(seed)) throw new RangeError("A secret seed is 64 hexadecimal characters")
  return secretRng(seed, 0)
}

/** `createSaveableRng` for a caller that never needs to save the position: same numbers for the same seed. */
export function createRng(seed: Seed): Rng {
  return createSaveableRng(seed)
}

/**
 * Carries on a stream from a position given by `save()`: the next numbers are the ones the saved stream would have drawn.
 * Throws a `RangeError` for anything `save()` could not have returned, because a missing or damaged position would silently
 * restart the stream (every game would then draw the same cards). The message never holds the position, which is a secret.
 */
export function restoreRng(saved: RngPosition): SaveableRng {
  if (typeof saved === "string") {
    const [, secret, drawn] = SECRET_POSITION.exec(saved) ?? []
    if (secret !== undefined) return secretRng(secret, Number(drawn))
  } else if (Number.isInteger(saved) && saved >= 0 && saved < 2 ** 32) {
    return numericRng(saved)
  }
  throw new RangeError("Not a saved random position: keep what `save()` returned")
}

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j] as T, result[i] as T]
  }
  return result
}

/**
 * A fresh secret seed, like the one the server draws, for callers that did not provide one.
 * The only function of the kit that is not deterministic: call it from `setup` when `seed` is missing, and nowhere else.
 */
export function randomSeed(): string {
  return secretOf(crypto.getRandomValues(new Uint32Array(KEY_WORDS)))
}

/** Murmur3 finalizer: mixes the bits of a 32-bit integer. */
function mix32(value: number): number {
  let x = value >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return (x ^ (x >>> 16)) >>> 0
}

/**
 * The seed of an independent stream, derived from the game seed and a few public integers: another set of `parts` is another stream, and none tells
 * anything of the others or of the game seed. A game gives the ids of its cards a stream of their own (see `issueIds`), so that issuing ids never moves the shuffles.
 * A secret seed gives a secret seed, a number an unsigned 32-bit integer (from the bits above 2^32, which the stream of the number itself leaves out).
 */
export function sideSeed(seed: string, ...parts: number[]): string
export function sideSeed(seed: number, ...parts: number[]): number
export function sideSeed(seed: Seed, ...parts: number[]): Seed
export function sideSeed(seed: Seed, ...parts: number[]): Seed {
  if (typeof seed === "number") {
    let h = mix32(Math.floor(seed / 2 ** 32) ^ 0x9e3779b9)
    for (const part of parts) h = mix32(h + Math.imul(part >>> 0, 0x27d4eb2f))
    return h
  }
  if (!SECRET.test(seed)) throw new RangeError("A secret seed is 64 hexadecimal characters")
  // The number of parts is in every nonce, so that (3, 4) and (3, 4, 5) share no step
  const steps = parts.length === 0 ? [0] : parts
  return steps.reduce((secret, part, i) => secretOf(chachaBlock(keyOf(secret), part, [SIDE, i, parts.length])), seed)
}
