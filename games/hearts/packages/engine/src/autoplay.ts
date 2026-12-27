import { EngineError } from "@pbgo/engine-kit"
import { passCards, playCard } from "./actions"
import { type Ctx, clocked, PASS_SIZE, pointsOf, QUEEN_OF_SPADES, seatsOf, waitingFor } from "./machine"
import { legalCards } from "./rules"
import type { Card } from "./types"

/** How much a card is worth getting rid of: the queen of spades, then the high spades that may catch her, then the high hearts, then the rest by rank */
const danger = (card: Card) => (card.id === QUEEN_OF_SPADES ? 100 : card.suit === "spades" && card.rank > 12 ? 80 + card.rank : pointsOf(card) > 0 ? 40 + card.rank : card.rank)

/** The move of an absent player, deterministic: the three most dangerous cards are given, and the lowest card that may be played is played */
function play(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  const seat = seatsOf(s).indexOf(playerId)
  const { hand } = s.players[seat]!
  if (s.phase === "passing") {
    const given = [...hand].sort((a, b) => danger(b) - danger(a) || a.id.localeCompare(b.id)).slice(0, PASS_SIZE)
    passCards(ctx, seat, given.map((card) => card.id))
    return
  }
  const lowest = [...legalCards(s, hand)].sort((a, b) => a.rank - b.rank || a.id.localeCompare(b.id))[0]!
  playCard(ctx, seat, lowest.id)
}

export function autoPlay(ctx: Ctx, playerId: string, at?: number): void {
  clocked(ctx, at, () => play(ctx, playerId))
}

export function timeout(ctx: Ctx, at?: number): void {
  const { s } = ctx
  if (s.timer === null) throw new EngineError("INVALID_ACTION")
  clocked(ctx, at, () => {
    for (const id of waitingFor(s)) if (waitingFor(s).includes(id)) play(ctx, id)
  })
}
