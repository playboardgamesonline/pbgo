import { deal, noteEvent, playerAt, shuffle } from "@pbgo/engine-kit"
import { deckFor, handSizeFor } from "./catalogue"
import { type Ctx, isOver, totalsOf, winnersOf } from "./machine"
import { nextLeaderOf, pileValue } from "./scoring"

/** How a round goes, from the deal to the points. */

/** Who leads a round after the first: the lowest total nobody shares, else a player drawn at random */
const leaderAfter = (ctx: Ctx): number => nextLeaderOf(totalsOf(ctx.s)) ?? Math.floor(ctx.rng() * ctx.s.seats.length)

/** Deals a round: every card is gathered and shuffled; two are set aside unseen at three and four players */
export function startRound(ctx: Ctx, leader?: number): void {
  const { s } = ctx
  const players = s.seats.length
  s.leader = leader ?? leaderAfter(ctx)
  s.hands = deal(shuffle(deckFor(players), ctx.rng), players, handSizeFor(players)).hands
  s.piles = s.seats.map(() => [])
  s.trick = []
  s.lastTrick = []
  s.cancelled = []
  s.round = s.scores.length + 1
  delete s.break
  noteEvent(ctx, { type: "deal", round: s.round, leader: playerAt(s.seats, s.leader) })
}

/** Every hand is empty: each pile is counted, and the game is over once a total is beyond the target */
export function endRound(ctx: Ctx): void {
  const { s } = ctx
  const points = s.piles.map(pileValue)
  s.scores.push(points)
  noteEvent(ctx, { type: "scored", points, totals: totalsOf(s) })
  if (isOver(s)) noteEvent(ctx, { type: "over", winners: winnersOf(s) })
}
