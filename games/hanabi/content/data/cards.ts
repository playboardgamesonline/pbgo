import type { SeedDoc } from "@pbgo/content-kit"
import { RANKS, SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { Rank, SuitKey } from "../../apps/studio/schemaTypes/constants.ts"

/** Copies of each value in a colour (2019 rulebook, p. 1; Grands Feux rulebook, p. 9 for the multicolor cards): three 1s, two each of 2, 3 and 4, one 5. */
const COPIES: Record<Rank, number> = { 1: 3, 2: 2, 3: 2, 4: 2, 5: 1 }

/**
 * The black firework is built from 5 down to 1 (Black Powder, Grands Feux rulebook, p. 10), and its cards are the same curve turned around: three 5s and one 1, as the picture of the
 * ten black cards on that page shows. Only the copies follow from it here; the order a firework is built in is a rule, the engine's.
 */
const COPIES_TURNED: Record<Rank, number> = { 1: 1, 2: 2, 3: 2, 4: 2, 5: 3 }

export const cardId = (suit: SuitKey, rank: Rank) => `card-${suit}-${rank}`

export const quantityOf = (suit: SuitKey, rank: Rank): number => (suit === "black" ? COPIES_TURNED : COPIES)[rank]

/** The 35 faces: one document per colour and value, with the number of copies (the fields in the order of the Studio form). 25 faces and 50 cards for the base game, 10 more faces for each card expansion. */
export function buildCards(): SeedDoc[] {
  return SUIT_KEYS.flatMap((suit) =>
    RANKS.map((rank) => ({
      _id: cardId(suit, rank),
      _type: "card",
      rank,
      suit,
      quantity: quantityOf(suit, rank),
    })),
  )
}
