import { noteEvent, openSubmissions, shuffle } from "@pbgo/engine-kit"
import { type Ctx, clocked, DECK, handSizeOf, seatsOf } from "./machine"

/** Deals a round: a hand each, and the simultaneous step first when the option is on. */
export function deal(ctx: Ctx, round: number): void {
  const { s } = ctx
  const deck = shuffle(DECK, ctx.rng)
  const size = handSizeOf(s)
  s.players.forEach((player, seat) => {
    player.hand = deck.slice(seat * size, (seat + 1) * size)
    player.pointsPerRound.push(0)
  })
  s.round = round
  s.activePlayer = s.roundLeader
  s.trick = []
  delete s.break
  s.phase = s.options.bids ? "bidding" : "playing"
  s.bids = s.options.bids ? openSubmissions(seatsOf(s)) : {}
  noteEvent(ctx, { type: "newRound", round })
}

/** The break is over: the next player leads, and the round is dealt */
export function nextRound(ctx: Ctx, at?: number): void {
  const { s } = ctx
  clocked(ctx, at, () => {
    s.roundLeader = (s.roundLeader + 1) % s.players.length
    deal(ctx, s.round + 1)
  })
}
