import { noteEvent, shuffle } from "@pbgo/engine-kit"
import { type Ctx, clocked, FULL_DECK, sortHand } from "./machine"
import { HAND } from "./types"

/** Deals a round: 13 cards each, the next card turned up to start the discard pile, and the first turn to the player after the dealer */
export function deal(ctx: Ctx, round: number): void {
  const { s } = ctx
  const n = s.players.length
  const deck = shuffle([...FULL_DECK], ctx.rng)
  s.players.forEach((player, seat) => {
    player.hand = sortHand(deck.slice(seat * HAND, (seat + 1) * HAND))
    player.opened = false
  })
  s.discard = [deck[n * HAND]!]
  s.stock = deck.slice(n * HAND + 1)
  s.melds = []
  s.restocks = 0
  s.round = round
  s.phase = "playing"
  delete s.break
  s.turnStep = "draw"
  s.taken = null
  s.activePlayer = (s.dealer + 1) % n
  noteEvent(ctx, { type: "newRound", round, dealerId: s.players[s.dealer]!.id })
}

/** The stock is empty: the discard pile but its top card is shuffled into a new stock, once a round */
export function restock(ctx: Ctx): void {
  const { s } = ctx
  const top = s.discard[s.discard.length - 1]
  const rest = s.discard.slice(0, -1)
  s.stock = shuffle(rest, ctx.rng)
  s.discard = top ? [top] : []
  s.restocks += 1
  noteEvent(ctx, { type: "reshuffled", count: s.stock.length })
}

/** The break is over: the next player deals the next round */
export function nextRound(ctx: Ctx, at?: number): void {
  const { s } = ctx
  clocked(ctx, at, () => {
    s.dealer = (s.dealer + 1) % s.players.length
    deal(ctx, s.round + 1)
  })
}
