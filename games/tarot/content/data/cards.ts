import type { SeedDoc } from "@pbgo/content-kit"
import { type KindKey, RANKS, SUIT_KEYS, TRUMP_RANKS } from "../../apps/studio/schemaTypes/constants.ts"

/** The engine's id of a card: `hearts-12`, `trump-21`, `excuse` */
const engineId = (suit: KindKey, rank: number) => (suit === "excuse" ? "excuse" : `${suit}-${rank}`)

/** The `_id` of a card: `card-` before the engine's id (`card-hearts-12`, `card-trump-21`, `card-excuse`). */
export const cardDocId = (suit: KindKey, rank: number) => `card-${engineId(suit, rank)}`

export type CardRef = { suit: KindKey; rank: number; id: string }

/** The 78 cards in the engine's order: the four suits from the ace to the king, the 21 trumps, the excuse. */
export const CARD_LIST: CardRef[] = [
  ...SUIT_KEYS.flatMap((suit) => RANKS.map((rank) => ({ suit, rank, id: cardDocId(suit, rank) }))),
  ...TRUMP_RANKS.map((rank) => ({ suit: "trump" as const, rank, id: cardDocId("trump", rank) })),
  { suit: "excuse", rank: 0, id: cardDocId("excuse", 0) },
]

/** The seed documents of the 78 cards: no text, the face comes with the art. */
export function buildCards(): SeedDoc[] {
  return CARD_LIST.map(({ suit, rank, id }) => ({ _id: id, _type: "card", suit, rank }))
}
