/**
 * The cards of Pili Pili, as data (rules spec, Components).
 *
 * - `CARD_KEYS`: every face of the deck: the 55 numbered cards, `n-1` to `n-55`, then the Joker, `joker`. The keys are a contract: they are what a `Face` of a view says and what the owner's art files are named
 *   after. Append only, never rename.
 * - `CATALOGUE`: the 56 cards of the deck, one face each. A card is its index in it; it is never stored (lean state): the state holds the opaque id each index holds this round.
 *
 * The colour of a numbered card plays no role (p. 5): the rules read its number only, and the Joker has no number until it is played (p. 5).
 */

/** The highest number printed on a card (p. 4). */
export const TOP_NUMBER = 55

/** The values a Joker may be given when it is played, from 0 to 56 (p. 5). */
export const JOKER_MIN = 0
export const JOKER_MAX = 56

/** The face of a numbered card: `n-1` … `n-55`. */
export type NumberKey = `n-${number}`

/** Every face of the game. */
export type CardKey = NumberKey | "joker"

/** The Joker's face. */
export const JOKER: CardKey = "joker"

/** The face of the card numbered `number`. */
export const numberKey = (number: number): NumberKey => `n-${number}`

/** The keys of the numbered cards, 1 to 55. */
export const NUMBER_KEYS: readonly NumberKey[] = Array.from({ length: TOP_NUMBER }, (_, i) => numberKey(i + 1))

/** Every face, the numbered cards first, in the order of their numbers, then the Joker. */
export const CARD_KEYS: readonly CardKey[] = [...NUMBER_KEYS, JOKER]

/** The 56 cards of the deck (p. 4): one card of each face. */
export const CATALOGUE: readonly CardKey[] = CARD_KEYS

/** The number printed on a face, `null` for the Joker. A key that is not a face is a mistake of the caller. */
export function numberOf(key: CardKey): number | null {
  if (key === JOKER) return null
  const number = Number(key.slice(2))
  if (!/^n-\d+$/.test(key) || number < 1 || number > TOP_NUMBER) throw new RangeError(`Unknown card face "${key}"`)
  return number
}
