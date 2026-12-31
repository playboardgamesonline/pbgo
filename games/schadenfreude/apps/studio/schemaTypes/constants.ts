// Plain data, no Sanity import: read by the schema, by the seed (games/schadenfreude/content) and by its tests. The keys are the engine's (`catalogue.ts`), which `content/parity` checks: append only, never rename.

export const SUIT_KEYS = ["dagger", "potion", "axe", "helm"] as const
export type SuitKey = (typeof SUIT_KEYS)[number]

/** A Jester has no suit: it is a category of its own in the Studio, since its two cards are filed with the others */
export const CATEGORY_KEYS = [...SUIT_KEYS, "jester"] as const
export type CategoryKey = (typeof CATEGORY_KEYS)[number]

export const CATEGORIES: { title: string; value: CategoryKey }[] = [
  { title: "Daggers", value: "dagger" },
  { title: "Potions", value: "potion" },
  { title: "Axes", value: "axe" },
  { title: "Helms", value: "helm" },
  { title: "Jester", value: "jester" },
]

/** The values printed on the cards: -3 to 9 with no zero in the suits, 0 and 10 for the Jesters */
export const VALUES = [-3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const
export const JESTER_VALUES = [0, 10] as const
export const VALUE_CHOICES = [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((value) => ({ title: String(value), value }))

/** The five score markers, in the order of the seats */
export const MARKER_KEYS = ["archer", "witch", "knight", "queen", "viking"] as const
export type MarkerKey = (typeof MARKER_KEYS)[number]

/** The field of the `game` document that holds the front of a marker */
export const markerField = (key: MarkerKey) => `marker${key.charAt(0).toUpperCase()}${key.slice(1)}`

/** The field of the `game` document that holds the reference card of a marker's player: its side for four and five players */
export const aidField = (key: MarkerKey) => `aid${key.charAt(0).toUpperCase()}${key.slice(1)}`

export const titleOf = (choices: { title: string; value: string | number }[], value: unknown) => choices.find((choice) => choice.value === value)?.title
