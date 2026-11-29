import type { SeedDoc } from "@pbgo/content-kit"
import { COLOR_KEYS, NUMBERS } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardNumber, ColorKey } from "../../apps/studio/schemaTypes/constants.ts"

// The 54 cards of the box, numbered 1 to 9 in six colours, one card of each number in each colour (rulebook, p. 1). A card holds no text: what it does is the engine's, and the rules are the publisher's PDFs in `settings`.
// It is named by its number and its colour, so it has no name to translate, and no quantity: every card is the only one of its kind. The Viking each number shows (the rulebook's archetypes) has no effect on play and is not a field.

/** The `_id` of a card: `card-red-3`, the name of the owner's file of its face (`CARD_RED_3.png`). */
export const cardId = (color: ColorKey, number: CardNumber) => `card-${color}-${number}`

/** A card of the deck: its colour, its number and its `_id`. */
export type CardRef = { color: ColorKey; number: CardNumber; id: string }

/** The 54 cards, colour by colour in the order of their keys, and 1 to 9 in each. */
export const CARD_LIST: CardRef[] = COLOR_KEYS.flatMap((color) => NUMBERS.map((number) => ({ color, number, id: cardId(color, number) })))

/** The seed documents of the 54 cards, with the fields in the order of the Studio form (the visual comes with the art). */
export function buildCards(): SeedDoc[] {
  return CARD_LIST.map(({ color, number, id }) => ({ _id: id, _type: "card", number, color }))
}
