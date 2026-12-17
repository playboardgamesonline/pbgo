/**
 * The cards of Hanabi, as data (2019 rulebook, p. 1).
 *
 * - `COLORS`: the seven colours, in the order of the Studio's colours (`SUIT_KEYS` of `apps/studio/schemaTypes/constants.ts`). The keys are a contract: they are the keys of the `suit` documents, what a face says and what the art files are named after
 *   (`card-red-3`). Append only, never rename. `content/parity/engine.test.ts` keeps both sides equal.
 * - `VALUES` and `COPIES`: the five values and how many cards of each a colour holds, 1, 1, 1, 2, 2, 3, 3, 4, 4 and 5.
 * - `CATALOGUE`: the 50 cards of the base game, colour by colour and value by value, by face (`catalogueOf` adds the cards of the expansions). A card is its index in it; it is never stored (lean
 *   state): the state holds the opaque id each index holds.
 * - `RATINGS`: the scale the score is rated on (pp. 6–7), with the Studio's keys.
 *
 * The rules read the colour and the value of a card, never its key. The multicolor and black colours, the bonus tiles and the Divine rating belong to the
 * three expansions of Hanabi Grands Feux (2019 rulebook of the box Grands Feux, pp. 9–11), each an option of the table (`options.ts`).
 */

/**
 * The seven colours, in the order of the Studio's `suit` list: the five of the base game (p. 1), the multicolor one of Avalanche of Colors and the black one
 * of Black Powder (Grands Feux rulebook, pp. 9 and 10). A table plays the base five and the colours of the expansions it was opened with (`colorsInPlay`).
 */
export const COLORS = ["white", "red", "blue", "yellow", "green", "multi", "black"] as const
export type Color = (typeof COLORS)[number]

/** The five colours of the base game (p. 1): the only colours a piece of information may name (the multicolor and black cards are never named: Grands Feux, pp. 9 and 10). */
export const BASE_COLORS = ["white", "red", "blue", "yellow", "green"] as const satisfies readonly Color[]
export type BaseColor = (typeof BASE_COLORS)[number]

/** The colours a piece of information may name: the five of the base game, whatever the expansions. */
export const CLUE_COLORS: readonly Color[] = BASE_COLORS

/** The values of a colour, from the 1 a firework starts with to the 5 that completes it (p. 5). */
export const VALUES = [1, 2, 3, 4, 5] as const
export type Value = (typeof VALUES)[number]

/** The highest value: the card that completes a firework (p. 5), and the black firework's first card (Grands Feux, p. 10). */
export const TOP_VALUE: Value = 5

/** How many cards of each value a colour holds: three 1s, two 2s, two 3s, two 4s and one 5 (p. 1), by value, from the 1. The multicolor colour has the same (Grands Feux, p. 9). */
export const COPIES: readonly number[] = [3, 2, 2, 2, 1]

/** The black colour, built from 5 down to 1, has the curve turned around: one 1, two 2s, two 3s, two 4s and three 5s (Grands Feux, p. 10). */
export const BLACK_COPIES: readonly number[] = [1, 2, 2, 2, 3]

/** The face of a card, its colour and its value: `red-3`. The Studio's card is the same key after `card-`. */
export type Face = `${Color}-${Value}`

export const faceKey = (color: Color, value: Value): Face => `${color}-${value}`

/** The 35 faces, colour by colour and value by value: the copies of a face are alike. */
export const FACES: readonly Face[] = COLORS.flatMap((color) => VALUES.map((value) => faceKey(color, value)))

/** The copies of a value in a colour: the black curve is turned around. */
export function copiesOf(value: Value, color: Color = "white"): number {
  return (color === "black" ? BLACK_COPIES : COPIES)[value - 1] ?? 0
}

/** The ten cards of a colour, value by value, each value its copies. */
const cardsOf = (color: Color): Face[] => VALUES.flatMap((value) => Array.from({ length: copiesOf(value, color) }, () => faceKey(color, value)))

/**
 * The cards of a table, colour by colour in the order of `COLORS`, then value by value: the 50 of the base game, then the 10 multicolor ones and the 10 black
 * ones of the expansions it plays. A card is its index here; a table's list never changes, and a table with no expansion has the 50 of the base game in the
 * same order as before the expansions existed, so a stored game reads the same.
 */
export function catalogueOf(colors: readonly Color[]): readonly Face[] {
  return COLORS.filter((color) => colors.includes(color)).flatMap(cardsOf)
}

/** The 50 cards of the base game (p. 1), colour by colour, then value by value, each value its copies. */
export const CATALOGUE: readonly Face[] = catalogueOf(BASE_COLORS)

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

/** The score of the five fireworks complete: 25 (p. 6). Avalanche of Colors raises it to 30 (Grands Feux, p. 9); Black Powder leaves it at 25 (p. 10). */
export const TOP_SCORE = BASE_COLORS.length * TOP_VALUE

/**
 * The ratings of the scale of pp. 6–7, lowest first, with the keys of the Studio (`RATING_KEYS`); the words are in its Copy, the Score ratings tab. Divine is
 * Avalanche of Colors' perfect 30 (Grands Feux, p. 9).
 */
export const RATING_KEYS = ["risible", "mediocre", "honorable", "excellent", "extraordinary", "legendary", "divine"] as const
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

/** The scale of a table that plays Avalanche of Colors (Grands Feux, p. 9): Legendary covers 25 to 29, and 30 is Divine. */
export const AVALANCHE_RATINGS: readonly { key: RatingKey; from: number; to: number }[] = [
  ...RATINGS.slice(0, -1),
  { key: "legendary", from: 25, to: 29 },
  { key: "divine", from: 30, to: 30 },
]

/** The rating of a score (pp. 6–7), on the scale of Avalanche of Colors when the table plays it. A score off the scale is a bug of the engine. */
export function ratingOf(score: number, avalanche = false): RatingKey {
  const rating = (avalanche ? AVALANCHE_RATINGS : RATINGS).find(({ from, to }) => score >= from && score <= to)
  if (rating === undefined) throw new RangeError(`No rating covers a score of ${score}`)
  return rating.key
}

/**
 * The six bonus tiles of 5 Flamboyants (Grands Feux, p. 11), in the order of the rulebook, with the Studio's keys (`BONUS_TILE_KEYS`): a tile in the state is
 * its index here.
 * - `extraClue`: a blue token comes back.
 * - `repair`: a red token leaves the lid, and a blue token comes back (it comes back all the same with no red token in the lid).
 * - `colorClue`, `numberClue`: a piece of information about a colour, or a value, given for free to the player of one's choice.
 * - `recycle`: a card of the discard pile shuffled back into the draw pile (with the draw pile empty, the effect of `secondChance` instead).
 * - `secondChance`: a card of the discard pile that fits its firework laid on it (lost when none fits; a 5 turns a new tile).
 */
export const BONUS_TILES = ["extraClue", "repair", "colorClue", "numberClue", "recycle", "secondChance"] as const
export type BonusTile = (typeof BONUS_TILES)[number]
