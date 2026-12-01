import type { SeedDoc } from "@pbgo/content-kit"
import { CARD_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardKey } from "../../apps/studio/schemaTypes/constants.ts"

// A card holds no text of its own: what a card does is the engine's, and the rules are the publisher's PDFs linked in `settings`. Every card is the two values printed on it, which its key already says
// (with its setup symbol or its star): it has no name, so nothing to translate.

/** The four cards that come twice among the 40, with no setup symbol (the owner's card sheet, read in the rules spec: Components). Every other card comes once. */
export const TWICE: CardKey[] = ["2-4", "2-5", "1-6", "1-7"]

/** The `_id` of a card: `card-2-4`, `card-3-4-d4`, `card-1-5-star`. */
export const cardId = (key: CardKey) => `card-${key}`

/** A card of the game: its key in the Studio, its `_id` and its place in the list, the order of the card sheet. */
export type CardRef = { key: CardKey; order: number; id: string }

/** The 36 different cards, in the order of the card sheet. */
export const CARD_LIST: CardRef[] = CARD_KEYS.map((key, order) => ({ key, order, id: cardId(key) }))

/** The seed documents of the 36 cards. */
export function buildCards(): SeedDoc[] {
  return CARD_LIST.map(({ key, order, id }) => ({ _id: id, _type: "card", key, order, quantity: TWICE.includes(key) ? 2 : 1 }))
}
