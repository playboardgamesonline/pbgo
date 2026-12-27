import { noteEvent, openSubmissions, shuffle } from "@pbgo/engine-kit"
import { type Ctx, clocked, deckFor, directionOf, seatsOf, sortHand, TWO_OF_CLUBS } from "./machine"

/** Deals a round: the whole deck shared out, then the passing step, or the first trick on a round where the cards stay */
export function deal(ctx: Ctx, round: number): void {
  const { s } = ctx
  const deck = shuffle(deckFor(s.players.length), ctx.rng)
  const size = deck.length / s.players.length
  s.players.forEach((player, seat) => {
    player.hand = sortHand(deck.slice(seat * size, (seat + 1) * size))
    player.taken = []
  })
  s.round = round
  s.trick = []
  // `lastTrick` is kept: the last trick of a round stays the one seen, its cards public, while the next round is dealt
  s.tricksPlayed = 0
  s.heartsBroken = false
  delete s.break
  const direction = directionOf(round, s.players.length)
  noteEvent(ctx, { type: "newRound", round, direction })
  if (direction === "hold") startPlay(ctx)
  else {
    s.phase = "passing"
    s.passes = openSubmissions(seatsOf(s))
  }
}

/** The first trick: whoever holds the two of clubs leads it */
export function startPlay(ctx: Ctx): void {
  const { s } = ctx
  s.phase = "playing"
  s.passes = {}
  s.activePlayer = Math.max(
    0,
    s.players.findIndex((player) => player.hand.some((card) => card.id === TWO_OF_CLUBS)),
  )
}

/** The break is over: the next round is dealt */
export function nextRound(ctx: Ctx, at?: number): void {
  clocked(ctx, at, () => deal(ctx, ctx.s.round + 1))
}
