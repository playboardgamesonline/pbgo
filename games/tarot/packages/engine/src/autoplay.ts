import { EngineError } from "@pbgo/engine-kit"
import { bid, call, callable, discard, discardable, openContracts, playCard, slam } from "./actions"
import { type Ctx, clocked, halvesOf, isBout, seatsOf, waitingFor } from "./machine"
import { legalCards } from "./rules"
import type { Card, Contract } from "./types"

/** How strong a hand is, roughly: the bouts, the trumps (the high ones more), the kings */
function strength(hand: readonly Card[]): number {
  return hand.reduce((sum, card) => sum + (isBout(card) ? 10 : card.suit === "trump" ? (card.rank >= 16 ? 3 : 2) : card.rank === 14 ? 4 : card.rank === 13 ? 2 : 0), 0)
}

const weakest = (cards: readonly Card[]) => [...cards].sort((a, b) => halvesOf(a) - halvesOf(b) || a.rank - b.rank || a.id.localeCompare(b.id))[0]!

/** The move of an absent player, deterministic: bids on a strong hand (the last to speak takes a petite rather than deal again), calls the first king it can, puts its weakest cards aside, announces no chelem and shows no poignée, plays its weakest card (the excuse last) */
function play(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  const seat = seatsOf(s).indexOf(playerId)
  const hand = s.players[seat]!.hand
  switch (s.phase) {
    case "bidding": {
      // a hand of 15 cards at 5 is as strong as one of 18 at 4 with fewer points
      const score = (strength(hand) * 18) / hand.length
      // the last to speak takes a petite when nobody took, so that an absent table does not deal again and again
      const last = s.said.filter((said) => said === null).length === 1 && s.taker === null
      const wish: Contract | "pass" = score >= 70 ? "gardeSans" : score >= 52 ? "garde" : score >= 40 || last ? "petite" : "pass"
      return bid(ctx, seat, wish !== "pass" && openContracts(s.contract).includes(wish) ? wish : "pass")
    }
    case "calling":
      return call(ctx, seat, callable(s, seat)[0])
    case "discarding": {
      const pool = [...discardable(hand, s.chien.length)].sort((a, b) => halvesOf(a) - halvesOf(b) || a.rank - b.rank || a.id.localeCompare(b.id))
      return discard(
        ctx,
        seat,
        pool.slice(0, s.chien.length).map((card) => card.id),
      )
    }
    case "slam":
      // an absent taker never announces a chelem
      return slam(ctx, seat, false)
    case "playing": {
      const legal = legalCards(s, seat)
      const plain = legal.filter((card) => card.suit !== "excuse")
      return playCard(ctx, seat, weakest(plain.length > 0 ? plain : legal).id)
    }
  }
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
