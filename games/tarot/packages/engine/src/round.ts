import { noteEvent, shuffle } from "@pbgo/engine-kit"
import { type Ctx, clocked, DEAL, FULL_DECK, sortHand } from "./machine"
import { type Contract, MULTIPLIER } from "./types"

/** Deals a round: the hands and the chien, and the bidding from the player after the dealer */
export function deal(ctx: Ctx, round: number): void {
  const { s } = ctx
  const n = s.players.length
  const { hand, chien } = DEAL[n]!
  const deck = shuffle([...FULL_DECK], ctx.rng)
  s.players.forEach((player, seat) => {
    player.hand = sortHand(deck.slice(seat * hand, (seat + 1) * hand))
    player.taken = []
  })
  s.chien = deck.slice(n * hand, n * hand + chien)
  s.round = round
  delete s.break
  s.phase = "bidding"
  s.said = s.players.map(() => null)
  s.contract = null
  s.taker = null
  s.called = null
  s.partner = null
  s.partnerKnown = false
  s.aside = []
  s.trick = []
  // `lastTrick` is kept: the last trick of a round stays the one seen while the next round is dealt
  s.tricksPlayed = 0
  s.excuse = null
  s.petitAuBout = null
  s.handfuls = []
  s.slam = null
  s.winners = []
  s.activePlayer = (s.dealer + 1) % n
  noteEvent(ctx, { type: "newRound", round, dealerId: s.players[s.dealer]!.id })
}

/** Nobody took: the cards are dealt again by the next dealer, the round keeps its number */
export function redeal(ctx: Ctx): void {
  const { s } = ctx
  s.dealer = (s.dealer + 1) % s.players.length
  noteEvent(ctx, { type: "redeal", dealerId: s.players[s.dealer]!.id })
  deal(ctx, s.round)
}

/** The first trick is led by the player after the dealer; before it, the taker says whether they announce a chelem, when the option is on */
export function startPlay(ctx: Ctx): void {
  const { s } = ctx
  if (s.options.slam && s.taker !== null) {
    s.phase = "slam"
    s.activePlayer = s.taker
    return
  }
  s.phase = "playing"
  s.activePlayer = (s.dealer + 1) % s.players.length
}

/** The taker announced a chelem or not: the first trick starts, led by the taker when they announced one */
export function startTricks(ctx: Ctx, announced: boolean): void {
  const { s } = ctx
  s.slam = announced ? s.taker : null
  s.phase = "playing"
  s.activePlayer = announced ? s.taker! : (s.dealer + 1) % s.players.length
}

/** The contract is known (and the king called at 5 players): the taker of a petite or a garde takes the chien, shown to all; a garde sans or contre leaves it aside, unseen */
export function afterContract(ctx: Ctx): void {
  const { s } = ctx
  const contract = s.contract as Contract
  if (MULTIPLIER[contract] <= MULTIPLIER.garde) {
    noteEvent(ctx, { type: "chienShown", cards: s.chien })
    const taker = s.players[s.taker!]!
    taker.hand = sortHand([...taker.hand, ...s.chien])
    s.phase = "discarding"
    s.activePlayer = s.taker!
    return
  }
  s.aside = s.chien
  s.chien = []
  startPlay(ctx)
}

/** The break is over: the next player deals the next round */
export function nextRound(ctx: Ctx, at?: number): void {
  const { s } = ctx
  clocked(ctx, at, () => {
    s.dealer = (s.dealer + 1) % s.players.length
    deal(ctx, s.round + 1)
  })
}
