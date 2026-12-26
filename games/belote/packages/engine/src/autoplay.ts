import { EngineError } from "@pbgo/engine-kit"
import { bid, playCard } from "./actions"
import { type Ctx, clocked, pointsOf, powerOf, seatsOf, waitingFor } from "./machine"
import { legalCards } from "./rules"
import { type Card, SUITS, type Suit } from "./types"

/** Whether a hand is worth taking with `suit` as trump: its jack and one more trump, or its nine and two more */
function strong(hand: readonly Card[], suit: Suit): boolean {
  const trumps = hand.filter((card) => card.suit === suit)
  return (trumps.some((card) => card.rank === 11) && trumps.length >= 2) || (trumps.some((card) => card.rank === 9) && trumps.length >= 3)
}

/** The move of an absent player, deterministic: takes a strong suit, else passes; plays the card of the fewest points that may be played, the weakest of them */
function play(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  const seat = seatsOf(s).indexOf(playerId)
  const hand = s.players[seat]!.hand
  if (s.phase === "bidding") {
    const turned = s.turned!
    if (s.bidTurn === 1) return bid(ctx, seat, strong([...hand, turned], turned.suit), undefined)
    const suit = SUITS.find((each) => each !== turned.suit && strong(hand, each))
    return bid(ctx, seat, suit !== undefined, suit)
  }
  const weakest = [...legalCards(s, seat)].sort((a, b) => pointsOf(a, s.trump) - pointsOf(b, s.trump) || powerOf(a, s.trump) - powerOf(b, s.trump) || a.id.localeCompare(b.id))[0]!
  playCard(ctx, seat, weakest.id)
}

export function autoPlay(ctx: Ctx, playerId: string, at?: number): void {
  clocked(ctx, at, () => play(ctx, playerId))
}

export function timeout(ctx: Ctx, at?: number): void {
  const { s } = ctx
  if (s.timer === null) throw new EngineError("INVALID_ACTION")
  clocked(ctx, at, () => {
    const [id] = waitingFor(s)
    if (id) play(ctx, id)
  })
}
