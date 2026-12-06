// Plain data, no Sanity import: read by the schema, by the seed script (games/the-crew-the-quest-for-planet-nine/content) and by its tests.

/**
 * The four colors of the color cards and of the task cards, in the order of the rulebook (pink, blue, green, yellow: "five card suits: pink, blue, green, yellow, and rocket cards", p. 3). Each color has a symbol of its
 * own on its cards (p. 3): a looped arrow for blue, a triangle for green, a square for pink, a cross for yellow. A color is a category players see on the table, so it is a list of its own in the Studio (`color`), and a
 * card picks its color by key. The rocket cards, the fifth suit, are not a color: the box names them apart (p. 2), they have no symbol, and they are a list of their own. The key is the English word of the color, the
 * same in Sanity, in the art file names and in the engine: append only, never rename.
 */
export const COLOR_KEYS = ["pink", "blue", "green", "yellow"] as const
export type ColorKey = (typeof COLOR_KEYS)[number]

/** What the Studio lists a color under: its English name, the rulebook's (p. 3). */
export const COLORS: { title: string; value: ColorKey }[] = [
  { title: "Pink", value: "pink" },
  { title: "Blue", value: "blue" },
  { title: "Green", value: "green" },
  { title: "Yellow", value: "yellow" },
]

/** The values printed on the color cards and on the task cards, 1 to 9: one card of each value in each color, 36 cards of each kind (p. 2). */
export const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const
export type CardValue = (typeof VALUES)[number]

/** What the Studio lists a value under: the figure printed on the card. */
export const VALUE_CHOICES: { title: string; value: CardValue }[] = VALUES.map((value) => ({ title: String(value), value }))

/** The values of the four rocket cards, 1 to 4 (p. 2). That they are trumps, and that the rocket 4 makes the commander, are rules: the engine's. */
export const ROCKET_VALUES = [1, 2, 3, 4] as const
export type RocketValue = (typeof ROCKET_VALUES)[number]

export const ROCKET_VALUE_CHOICES: { title: string; value: RocketValue }[] = ROCKET_VALUES.map((value) => ({ title: String(value), value }))

/**
 * The ten task tokens (p. 2, p. 14): the five number tokens 1 to 5, the Ω token and the four arrow tokens, one to four chevrons. A token is named by the figure or the sign it prints, so it has no name to translate:
 * the key says which one it is, the same in Sanity, in the art file names and in the engine (append only, never rename). The order a token puts on its task is a rule, the engine's.
 */
export const TASK_TOKEN_KEYS = ["number-1", "number-2", "number-3", "number-4", "number-5", "omega", "arrow-1", "arrow-2", "arrow-3", "arrow-4"] as const
export type TaskTokenKey = (typeof TASK_TOKEN_KEYS)[number]

/** What the Studio lists a token under: its figure, its sign or its count of chevrons, as the rules spec names them (Task tokens). */
export const TASK_TOKENS: { title: string; value: TaskTokenKey }[] = [
  { title: "Number 1", value: "number-1" },
  { title: "Number 2", value: "number-2" },
  { title: "Number 3", value: "number-3" },
  { title: "Number 4", value: "number-4" },
  { title: "Number 5", value: "number-5" },
  { title: "Ω", value: "omega" },
  { title: "Arrow 1 (one chevron)", value: "arrow-1" },
  { title: "Arrow 2 (two chevrons)", value: "arrow-2" },
  { title: "Arrow 3 (three chevrons)", value: "arrow-3" },
  { title: "Arrow 4 (four chevrons)", value: "arrow-4" },
]

export const titleOf = (choices: { title: string; value: string | number }[], value: unknown) => choices.find((choice) => choice.value === value)?.title
