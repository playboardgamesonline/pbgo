import { CARDS, type ColorKey, type Face, type SpecialKey } from "@odin/engine"
import { fill, type Vocabulary } from "./words"

/** The name of a card, spoken: its colour (the name of its `color` document) and its number, in the game's words; the card of an expansion by its own name (the `name` of its `specialCard` document) */
export function cardName(face: Face, words: Vocabulary, colors: Record<ColorKey, string>, specials: Record<SpecialKey, string>): string {
  const { color, number } = CARDS[face.type]
  if (color === null) return specials[face.type as SpecialKey]
  return fill(words.cardName, { color: colors[color], number })
}
