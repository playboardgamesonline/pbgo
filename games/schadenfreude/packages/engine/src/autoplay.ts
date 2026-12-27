import { seatOf } from "@pbgo/engine-kit"
import { play } from "./actions"
import { type CardId, cardOf } from "./catalogue"
import { type Ctx, cardsOf } from "./machine"
import { ledOf, playable } from "./trick"

/** The move of an absent player, the plainest legal one: the card of the middle of what they may play, by value, so that they neither give the table away nor stop it. Deterministic, no random draw */
export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  const seat = seatOf(s.seats, playerId)
  const cards = playable(s.hands[seat]!, ledOf(cardsOf(s.trick))).sort((a: CardId, b: CardId) => cardOf(a).value - cardOf(b).value || (a < b ? -1 : 1))
  play(ctx, seat, cards[Math.floor(cards.length / 2)])
}
