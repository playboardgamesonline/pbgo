import type { SeedDoc } from "@pbgo/content-kit"
import { NUMBERS, SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardNumber, SuitKey } from "../../apps/studio/schemaTypes/constants.ts"

// A suited card holds no text of its own: it is named by its number and its suit, both printed on its face with the bonus of a 14, and what it beats is the engine's (the rules spec, docs/games/skull-king/rules.md,
// The cards). One card of each number in each suit, so no quantity.

/** The `_id` of a suited card: `suited-card-parrot-1` … `suited-card-jolly-roger-14`. */
export const suitedCardId = (suit: SuitKey, number: CardNumber) => `suited-card-${suit}-${number}`

/** A suited card of the deck: its suit, its number and its `_id`. */
export type SuitedCardRef = { suit: SuitKey; number: CardNumber; id: string }

/** The 56 suited cards, suit by suit in the order of the booklet (p. 3), 1 to 14 in each. */
export const SUITED_CARD_LIST: SuitedCardRef[] = SUIT_KEYS.flatMap((suit) => NUMBERS.map((number) => ({ suit, number, id: suitedCardId(suit, number) })))

/** The seed documents of the 56 suited cards. */
export function buildSuitedCards(): SeedDoc[] {
  return SUITED_CARD_LIST.map(({ suit, number, id }) => ({ _id: id, _type: "suitedCard", number, suit }))
}
