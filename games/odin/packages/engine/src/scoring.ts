import type { RoundsRule } from "@pbgo/engine-kit"
import { type CardKey, CARDS, SPECIAL_POINTS } from "./catalogue"
import { TARGET_SCORE } from "./options"
import type { State } from "./types"

/** How the points end a game (p. 1): after the deal that leaves a total at 15 or more, the lowest total wins, and players tied for it share the win. */
export const END_RULE: RoundsRule = { target: TARGET_SCORE, wins: "low", tie: "shared" }

/** How the points end the game of this table: `END_RULE`, to the points of the table when it has its own. */
export const rulesOf = (s: Pick<State, "goal">): RoundsRule => ({ ...END_RULE, target: s.goal ?? END_RULE.target })

/** The points one card left in a hand scores at the end of a deal: 1 (p. 1), and 5 for Thor's Hammer or the Grumpy Goat (their rules sheets). */
export function cardPoints(card: CardKey): number {
  return CARDS[card].color === null ? SPECIAL_POINTS : 1
}

/** The points of the cards left in a hand at the end of a deal: one for each card (p. 1), five for the card of an expansion, so the player who emptied their hand scores none. */
export function handPoints(cards: readonly CardKey[]): number {
  return cards.reduce((points, card) => points + cardPoints(card), 0)
}
