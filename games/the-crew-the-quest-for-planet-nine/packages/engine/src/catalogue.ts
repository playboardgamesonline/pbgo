/**
 * The box (p. 2): 40 playing cards, 36 task cards and 10 task tokens. The keys are the stable names the Studio, the seed and the art share (`apps/studio/schemaTypes/constants.ts`, held equal by
 * `content/parity/engine.test.ts`): append only, never rename. A playing card is an opaque id in the state; what it is comes from here.
 */

/** The four colors, in the order of the rulebook (p. 3). */
export const COLORS = ["pink", "blue", "green", "yellow"] as const
export type Color = (typeof COLORS)[number]

/** The values of the color cards and of the task cards, 1 to 9 (p. 2). */
export const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const
export type Value = (typeof VALUES)[number]

/** The values of the four rocket cards, the fifth suit (p. 2). */
export const ROCKET_VALUES = [1, 2, 3, 4] as const
export type RocketValue = (typeof ROCKET_VALUES)[number]

/** The rocket suit, trump in every trick (pp. 3–4). */
export const TRUMP = "rocket"
export type Suit = Color | typeof TRUMP

export type ColorKey = `${Color}-${Value}`
export type RocketKey = `rocket-${RocketValue}`
export type CardKey = ColorKey | RocketKey

/** The color card of a color and a value: `pink-7`. */
export const colorKey = (color: Color, value: Value): ColorKey => `${color}-${value}`

/** The 36 color cards, color by color and 1 to 9 in each. */
export const COLOR_CARDS: readonly ColorKey[] = COLORS.flatMap((color) => VALUES.map((value) => colorKey(color, value)))

/** The four rocket cards, 1 to 4. */
export const ROCKET_CARDS: readonly RocketKey[] = ROCKET_VALUES.map((value): RocketKey => `rocket-${value}`)

/** The 40 playing cards, one of each face: the color cards, then the rockets. An id of the state is aligned with this list. */
export const CATALOGUE: readonly CardKey[] = [...COLOR_CARDS, ...ROCKET_CARDS]

/** The rocket 4: its holder is the commander (p. 8), and at two players it is set aside before JARVIS's rows are laid (p. 19). */
export const COMMANDER_CARD: RocketKey = "rocket-4"

/** A task card names the color card of the same color and value (p. 8): the 36 task cards are keyed as the color cards. */
export type TaskKey = ColorKey
export const TASK_KEYS: readonly TaskKey[] = COLOR_CARDS

/** The ten task tokens (p. 14): the number tokens 1 to 5, the Ω token and the arrow tokens of one to four chevrons. */
export const TOKENS = ["number-1", "number-2", "number-3", "number-4", "number-5", "omega", "arrow-1", "arrow-2", "arrow-3", "arrow-4"] as const
export type Token = (typeof TOKENS)[number]

/** The suit of a card: its color, or the rocket suit. */
export function suitOf(key: CardKey): Suit {
  return key.slice(0, key.indexOf("-")) as Suit
}

/** The value printed on a card. */
export function valueOf(key: CardKey): number {
  return Number(key.slice(key.indexOf("-") + 1))
}

export const isRocket = (key: CardKey): key is RocketKey => suitOf(key) === TRUMP

/** The place of a number token (1 to 5) or of an arrow (1 to 4), `null` for the Ω token. */
export function rankOfToken(token: Token): number | null {
  return token === "omega" ? null : Number(token.slice(token.indexOf("-") + 1))
}

export const isNumberToken = (token: Token | null): boolean => token !== null && token.startsWith("number-")
export const isArrowToken = (token: Token | null): boolean => token !== null && token.startsWith("arrow-")
