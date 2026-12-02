import type { SeedDoc } from "@pbgo/content-kit"
import { COPIES, NUMBERS } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardNumber } from "../../apps/studio/schemaTypes/constants.ts"

// A card holds no text of its own: what a card does is the engine's, and the rules are the publisher's PDFs linked in `settings`. A card is the number printed on it: it has no name, so nothing to translate,
// and its colour and the numbers it is connected to are printed on its face (the rules spec, docs/games/trio/rules.md, Components and Connected numbers).

/** The `_id` of a card: `card-1` … `card-12`. */
export const cardId = (number: CardNumber) => `card-${number}`

/** A card of the game: its number and its `_id`. */
export type CardRef = { number: CardNumber; id: string }

/** The 12 numbers, in order. */
export const CARD_LIST: CardRef[] = NUMBERS.map((number) => ({ number, id: cardId(number) }))

/** The seed documents of the 12 numbers, three copies each: the 36 cards of the box. */
export function buildCards(): SeedDoc[] {
  return CARD_LIST.map(({ number, id }) => ({ _id: id, _type: "card", number, quantity: COPIES }))
}
