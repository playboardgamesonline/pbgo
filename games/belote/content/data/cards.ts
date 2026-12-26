import type { SeedDoc } from "@pbgo/content-kit"
import { RANKS, SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { Rank, SuitKey } from "../../apps/studio/schemaTypes/constants.ts"

/** The `_id` of a card: `card-clubs-7` … `card-hearts-14`, the engine's card id (`hearts-12`) after `card-`. */
export const cardDocId = (suit: SuitKey, rank: Rank) => `card-${suit}-${rank}`

export type CardRef = { suit: SuitKey; rank: Rank; id: string }

/** The 32 cards, suit by suit in the engine's order, 2 to the ace in each. */
export const CARD_LIST: CardRef[] = SUIT_KEYS.flatMap((suit) => RANKS.map((rank) => ({ suit, rank, id: cardDocId(suit, rank) })))

/** The seed documents of the 32 cards: no text, the face comes with the art. */
export function buildCards(): SeedDoc[] {
  return CARD_LIST.map(({ suit, rank, id }) => ({ _id: id, _type: "card", suit, rank }))
}
