// Plain data, no Sanity import: read by the schema, by the seed script (games/hanabi/content) and by its tests.

/**
 * The seven colours of the cards: the five of the base game (2019 rulebook, p. 1), the multicolor one of Avalanche of Colors and the black one of Black Powder (Grands Feux rulebook, pp. 9 and 10).
 * The key is the English id of a colour: the same in Sanity, in the art file names and in the engine. Append only, never rename.
 */
export const SUIT_KEYS = ["white", "red", "blue", "yellow", "green", "multi", "black"] as const
export type SuitKey = (typeof SUIT_KEYS)[number]

export const SUITS: { title: string; value: SuitKey }[] = [
  { title: "White", value: "white" },
  { title: "Red", value: "red" },
  { title: "Blue", value: "blue" },
  { title: "Yellow", value: "yellow" },
  { title: "Green", value: "green" },
  { title: "Multicolor", value: "multi" },
  { title: "Black", value: "black" },
]

/** Which box a colour comes from: the base game or one of the two card expansions of Hanabi Grands Feux. The engine plays the base game only for now. */
export const EXTENSION_KEYS = ["base", "avalanche", "blackPowder"] as const
export type ExtensionKey = (typeof EXTENSION_KEYS)[number]

export const EXTENSIONS: { title: string; value: ExtensionKey }[] = [
  { title: "Base game", value: "base" },
  { title: "Avalanche of Colors", value: "avalanche" },
  { title: "Black Powder", value: "blackPowder" },
]

/** The box of each colour, which the Studio shows beside the colours and the cards of an expansion. */
export const SUIT_EXTENSION: Record<SuitKey, ExtensionKey> = {
  white: "base",
  red: "base",
  blue: "base",
  yellow: "base",
  green: "base",
  multi: "avalanche",
  black: "blackPowder",
}

/** The expansion a list or a colour belongs to, written after its title in the Studio; nothing for the base game. */
export const expansionNote = (extension: unknown) => (extension && extension !== "base" ? titleOf(EXTENSIONS, extension) : undefined)

export const RANKS = [1, 2, 3, 4, 5] as const
export type Rank = (typeof RANKS)[number]

/** The score ratings, lowest first: the six of the 2019 rulebook (pp. 6–7) and Divine, the one Avalanche of Colors adds for a perfect 30 (Grands Feux rulebook, p. 9). The key is the stable id of a rating; its words are localized in `texts`. */
export const RATING_KEYS = ["risible", "mediocre", "honorable", "excellent", "extraordinary", "legendary", "divine"] as const
export type RatingKey = (typeof RATING_KEYS)[number]

/**
 * The points of each rating, as the rulebooks print them, for the titles of the Studio and the tests of the seed. Which rating a score gets is the engine's to compute (a rule, never a field of the
 * Studio). With Avalanche of Colors, Legendary covers 25 to 29 and Divine is 30.
 */
export const RATINGS: { value: RatingKey; title: string; from: number; to: number; extension?: ExtensionKey }[] = [
  { value: "risible", title: "Laughable", from: 0, to: 5 },
  { value: "mediocre", title: "Mediocre", from: 6, to: 10 },
  { value: "honorable", title: "Honorable", from: 11, to: 15 },
  { value: "excellent", title: "Excellent", from: 16, to: 20 },
  { value: "extraordinary", title: "Extraordinary", from: 21, to: 24 },
  { value: "legendary", title: "Legendary", from: 25, to: 25 },
  { value: "divine", title: "Divine", from: 30, to: 30, extension: "avalanche" },
]

/** The field of `texts` that holds the words of a rating: `ratingRisible`, `ratingDivine`… */
export const ratingField = (key: RatingKey) => `rating${key.charAt(0).toUpperCase()}${key.slice(1)}`

/** Tiles of the 5 Flamboyants expansion, numbered in the order the Grands Feux rulebook describes their effects (p. 11). */
export const BONUS_TILE_NUMBERS = [1, 2, 3, 4, 5, 6] as const
export type BonusTileNumber = (typeof BONUS_TILE_NUMBERS)[number]

/** English game keys of the six tiles, in the order of their numbers: the stable id of a tile (its name is localized). */
export const BONUS_TILE_KEYS = ["extraClue", "repair", "colorClue", "numberClue", "recycle", "secondChance"] as const
export type BonusTileKey = (typeof BONUS_TILE_KEYS)[number]

export const BONUS_TILES: { title: string; value: BonusTileKey }[] = [
  { title: "Extra clue", value: "extraClue" },
  { title: "Repair", value: "repair" },
  { title: "Color clue", value: "colorClue" },
  { title: "Number clue", value: "numberClue" },
  { title: "Recycle", value: "recycle" },
  { title: "Second chance", value: "secondChance" },
]

export function titleOf(list: { title: string; value: string }[], value: unknown) {
  return list.find((item) => item.value === value)?.title
}
