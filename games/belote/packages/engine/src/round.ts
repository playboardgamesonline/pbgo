import { noteEvent, shuffle } from "@pbgo/engine-kit"
import { type Ctx, clocked, FULL_DECK, sortHand } from "./machine"
import type { Suit } from "./types"

const FIRST_DEAL = 5

/** Deals a round: five cards each (three, then two), the next card turned up, and the bidding from the player after the dealer */
export function deal(ctx: Ctx, round: number): void {
  const { s } = ctx
  const n = s.players.length
  const deck = shuffle([...FULL_DECK], ctx.rng)
  s.players.forEach((player, seat) => {
    player.hand = sortHand(deck.slice(seat * FIRST_DEAL, (seat + 1) * FIRST_DEAL), null)
  })
  s.turned = deck[n * FIRST_DEAL]!
  s.stock = deck.slice(n * FIRST_DEAL + 1)
  s.round = round
  delete s.break
  s.phase = "bidding"
  s.bidTurn = 1
  s.said = s.players.map(() => null)
  s.trump = null
  s.taker = null
  s.trick = []
  // `lastTrick` is kept: the last trick of a round stays the one seen, its cards public, while the next round is dealt
  s.tricksPlayed = 0
  s.belote = null
  s.teams.forEach((team) => {
    team.taken = []
    team.tricks = 0
  })
  s.activePlayer = (s.dealer + 1) % n
  noteEvent(ctx, { type: "newRound", round, dealerId: s.players[s.dealer]!.id, turned: s.turned })
}

/** The contract is made: the taker gets the turned card and two more, the others three each, and the player after the dealer leads the first trick */
export function startPlay(ctx: Ctx, taker: number, trump: Suit): void {
  const { s } = ctx
  const n = s.players.length
  s.taker = taker
  s.trump = trump
  const stock = [...s.stock]
  for (let k = 1; k <= n; k++) {
    const seat = (s.dealer + k) % n
    const player = s.players[seat]!
    const more = seat === taker ? [s.turned!, ...stock.splice(0, 2)] : stock.splice(0, 3)
    player.hand = sortHand([...player.hand, ...more], trump)
  }
  s.players.forEach((player) => (player.hand = sortHand(player.hand, trump)))
  s.stock = []
  s.turned = null
  s.phase = "playing"
  s.activePlayer = (s.dealer + 1) % n
  const holder = s.players.findIndex((player) => player.hand.some((card) => card.suit === trump && card.rank === 13) && player.hand.some((card) => card.suit === trump && card.rank === 12))
  s.belote = holder >= 0 ? { seat: holder, played: 0 } : null
  noteEvent(ctx, { type: "contract", playerId: s.players[taker]!.id, trump })
}

/** Nobody took: the cards are dealt again by the next dealer, the round keeps its number */
export function redeal(ctx: Ctx): void {
  const { s } = ctx
  s.dealer = (s.dealer + 1) % s.players.length
  noteEvent(ctx, { type: "redeal", dealerId: s.players[s.dealer]!.id })
  deal(ctx, s.round)
}

/** The break is over: the next player deals the next round */
export function nextRound(ctx: Ctx, at?: number): void {
  const { s } = ctx
  clocked(ctx, at, () => {
    s.dealer = (s.dealer + 1) % s.players.length
    deal(ctx, s.round + 1)
  })
}
