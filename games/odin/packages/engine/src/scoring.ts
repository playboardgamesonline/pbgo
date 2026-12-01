import type { RoundsRule } from "@pbgo/engine-kit"
import type { CardKey } from "./catalogue"
import { TARGET_SCORE } from "./options"

/** How the points end a game (p. 1): after the deal that leaves a total at 15 or more, the lowest total wins, and players tied for it share the win. */
export const END_RULE: RoundsRule = { target: TARGET_SCORE, wins: "low", tie: "shared" }

/**
 * The points of the cards left in a hand at the end of a deal: one for each card (p. 1), so the player who emptied their hand scores none. The one place a card worth
 * more (an expansion's, worth 5) would change.
 */
export function handPoints(cards: readonly CardKey[]): number {
  return cards.length
}
