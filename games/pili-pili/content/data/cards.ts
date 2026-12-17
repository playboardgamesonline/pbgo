import type { SeedDoc } from "@pbgo/content-kit"
import { CARD_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardKey } from "../../apps/studio/schemaTypes/constants.ts"

/** The `_id` of a card: `card-n-17`, `card-joker`. */
export const cardId = (key: CardKey) => `card-${key}`

/**
 * The seed documents of the 56 cards of the deck (p. 4), the 55 numbered cards in the order of their numbers, then the Joker: the English game key only, the face coming with the art. No name (a numbered card
 * is named by its number, the Joker by the `joker` word of the board), no quantity (every card is the only one of its kind), no effect.
 */
export function buildCards(): SeedDoc[] {
  return CARD_KEYS.map((key) => ({ _id: cardId(key), _type: "card", key }))
}
