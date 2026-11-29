/**
 * The cards of Hanabi, as data (2019 rulebook, p. 1).
 *
 * - `COLORS`: the five colours of the base game, in the order of the Studio's colours (`SUIT_KEYS` of `apps/studio/schemaTypes/constants.ts`, its
 *   base game). The keys are a contract: they are the keys of the `suit` documents, what a face says and what the art files are named after
 *   (`card-red-3`). Append only, never rename. `content/parity/engine.test.ts` keeps both sides equal.
 * - `VALUES` and `COPIES`: the five values and how many cards of each a colour holds, 1, 1, 1, 2, 2, 3, 3, 4, 4 and 5.
 * - `CATALOGUE`: the 50 cards of the box, colour by colour and value by value, by face. A card is its index in it; it is never stored (lean
 *   state): the state holds the opaque id each index holds.
 * - `RATINGS`: the scale the score is rated on (pp. 6–7), with the Studio's keys.
 *
 * The rules read the colour and the value of a card, never its key. The multicolor and black colours, the bonus tiles and the Divine rating of the
 * Studio belong to the expansions of Hanabi Grands Feux, which the engine does not play: no room is kept for them here.
 */

/** The five colours, in the order of the Studio's `suit` list (p. 1). */
export const COLORS = ["white", "red", "blue", "yellow", "green"] as const
export type Color = (typeof COLORS)[number]

/** The values of a colour, from the 1 a firework starts with to the 5 that completes it (p. 5). */
export const VALUES = [1, 2, 3, 4, 5] as const
export type Value = (typeof VALUES)[number]

/** The highest value: the card that completes a firework (p. 5). */
export const TOP_VALUE: Value = 5

/** How many cards of each value a colour holds: three 1s, two 2s, two 3s, two 4s and one 5 (p. 1), by value, from the 1. */
export const COPIES: readonly number[] = [3, 2, 2, 2, 1]

/** The face of a card, its colour and its value: `red-3`. The Studio's card is the same key after `card-`. */
export type Face = `${Color}-${Value}`

export const faceKey = (color: Color, value: Value): Face => `${color}-${value}`

/** The 25 faces, colour by colour and value by value: the copies of a face are alike. */
export const FACES: readonly Face[] = COLORS.flatMap((color) => VALUES.map((value) => faceKey(color, value)))

/** The copies of a value in a colour. */
export function copiesOf(value: Value): number {
  return COPIES[value - 1] ?? 0
}

/** The 50 cards of the box, colour by colour, then value by value, each value its copies: a card is its index here. */
export const CATALOGUE: readonly Face[] = COLORS.flatMap((color) => VALUES.flatMap((value) => Array.from({ length: copiesOf(value) }, () => faceKey(color, value))))

const PARTS: ReadonlyMap<string, { color: Color; value: Value }> = new Map(COLORS.flatMap((color) => VALUES.map((value) => [faceKey(color, value), { color, value }] as const)))

/** The colour and the value of a face. A key that is no face of the game is a bug of the caller, never a player's: no player names a face. */
export function partsOf(face: Face): { color: Color; value: Value } {
  const parts = PARTS.get(face)
  if (parts === undefined) throw new RangeError(`Unknown face "${face}"`)
  return parts
}

/** The blue tokens of the box: the information that can be given before one comes back (pp. 1, 3). */
export const CLUE_TOKENS = 8

/** The red tokens of the box: the third one in the lid ends the game, lost (pp. 1, 6). */
export const MISTAKES_TO_LOSE = 3

/** The score of the five fireworks complete: 25 (p. 6). */
export const TOP_SCORE = COLORS.length * TOP_VALUE

/** The ratings of the scale of pp. 6–7, lowest first, with the keys of the Studio (`RATING_KEYS`); the words are in its Copy, the Score ratings tab. */
export const RATING_KEYS = ["risible", "mediocre", "honorable", "excellent", "extraordinary", "legendary"] as const
export type RatingKey = (typeof RATING_KEYS)[number]

/** The points each rating covers, both ends included (pp. 6–7): 5 or less is Laughable (`risible`), 25 is Legendary. */
export const RATINGS: readonly { key: RatingKey; from: number; to: number }[] = [
  { key: "risible", from: 0, to: 5 },
  { key: "mediocre", from: 6, to: 10 },
  { key: "honorable", from: 11, to: 15 },
  { key: "excellent", from: 16, to: 20 },
  { key: "extraordinary", from: 21, to: 24 },
  { key: "legendary", from: 25, to: 25 },
]

/** The rating of a score (pp. 6–7). A score that is not one of 0 to 25 is a bug of the engine. */
export function ratingOf(score: number): RatingKey {
  const rating = RATINGS.find(({ from, to }) => score >= from && score <= to)
  if (rating === undefined) throw new RangeError(`No rating covers a score of ${score}`)
  return rating.key
}
