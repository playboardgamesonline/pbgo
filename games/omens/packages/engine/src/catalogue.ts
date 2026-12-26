/**
 * The 35 Arcane cards of Présages (Omens), as data.
 *
 * - `CARD_KEYS`: every face, in the order of the values: the card at index `i` is worth `i + 1`. The keys are a contract: a `Face` of a view says them and the files of the art are named after them. The six
 *   cards worth 30 to 35 are all called "The Absolute" and do the same thing.
 * - A card is never stored: the state holds the opaque id that each index holds this round (lean state).
 *
 * The values are those of the edition on sale. The first printing of the booklet numbers some cards differently in its pictures (Mirror 12, Fear 14, Jealousy 22, Autumn 23): these are not the cards of the box.
 */

export const COLOURS = ["green", "yellow", "red", "blue"] as const
export type Colour = (typeof COLOURS)[number]

export const CARD_KEYS = [
  "life",
  "love",
  "friendship",
  "calm",
  "feast",
  "hope",
  "spring",
  "death",
  "lie",
  "riddle",
  "summer",
  "fear",
  "luck",
  "mirror",
  "law",
  "truth",
  "mischief",
  "day",
  "autumn",
  "harmony",
  "dream",
  "pride",
  "jealousy",
  "secret",
  "night",
  "sadness",
  "winter",
  "wrath",
  "betrayal",
  "absolute-30",
  "absolute-31",
  "absolute-32",
  "absolute-33",
  "absolute-34",
  "absolute-35",
] as const

export type CardKey = (typeof CARD_KEYS)[number]

/** The deck: one card of each face. */
export const CATALOGUE: readonly CardKey[] = CARD_KEYS

/** The lowest value of a card called "The Absolute". */
export const FIRST_ABSOLUTE = 30

/** The value printed on a card, from 1 to 35. */
export function valueOf(key: CardKey): number {
  return CARD_KEYS.indexOf(key) + 1
}

export const isAbsolute = (key: CardKey): boolean => valueOf(key) >= FIRST_ABSOLUTE

/** The cards called "The Absolute", from 30 to 35. */
export const ABSOLUTES: readonly CardKey[] = CARD_KEYS.filter(isAbsolute)

/** The colours of a card: one, by its value, but Mischief (17), which is of all four. */
export function coloursOf(key: CardKey): readonly Colour[] {
  const value = valueOf(key)
  if (value <= 8) return ["green"]
  if (value <= 16) return ["yellow"]
  if (value === 17) return COLOURS
  if (value <= 25) return ["red"]
  return ["blue"]
}

export const hasColour = (key: CardKey, colour: Colour): boolean => coloursOf(key).includes(colour)

/** When the effect of a card is played: as soon as the card is (the lightning), at the end of the bout (the hourglass), or never, for a card whose words only say what it is. */
export function timingOf(key: CardKey): "now" | "end" | "none" {
  if (key === "mischief") return "none"
  if (isAbsolute(key) || ["law", "dream", "jealousy", "secret", "wrath", "betrayal"].includes(key)) return "now"
  return "end"
}
