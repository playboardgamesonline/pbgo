import { deal, noteEvent, playerAt, shuffle } from "@pbgo/engine-kit"
import { HAND_SIZE } from "./catalogue"
import { type Ctx, cardsInPlay, dealNumber, isOver, keysOf, leftOf, placerOf, winnersOf } from "./machine"
import { handPoints } from "./scoring"

/** How a deal goes, from the shuffle to the points (rulebook, p. 1). */

/**
 * A deal is dealt: every card in play is gathered (the cards set aside and the discard included, the colours out at two players left out), shuffled, and nine are
 * dealt to each player; the rest is set aside face down, out of play until the next deal (27 at three players, 18 at four, 9 at five, none at six, 18 at two). The
 * cards are shuffled from the order of the catalogue, so where they lay before tells nothing. `starter` starts the deal: they lead its first round.
 */
export function startDeal(ctx: Ctx, starter: number): void {
  const { s } = ctx
  const { hands, pile } = deal(shuffle(cardsInPlay(s), ctx.rng), s.seats.length, HAND_SIZE)
  s.hands = hands
  s.aside = pile
  s.middle = []
  s.discard = []
  s.passes = 0
  s.starter = starter
  s.turn = starter
  noteEvent(ctx, { kind: "deal", number: dealNumber(s), starter: playerAt(s.seats, starter), aside: s.aside.length })
}

/**
 * Every player but one passed in a row since the set in the middle was placed (p. 1): the round is over. The set is discarded and nobody takes a card from it, every
 * player keeps their hand, and the player who placed it starts the next round.
 */
export function clearRound(ctx: Ctx): void {
  const { s } = ctx
  const placer = placerOf(s)
  if (placer === null) throw new RangeError("A round ends with a set in the middle")
  s.discard.push(...s.middle)
  s.middle = []
  s.passes = 0
  s.turn = placer
  noteEvent(ctx, { kind: "cleared", next: playerAt(s.seats, placer) })
}

/**
 * The deal is over: `ender` has no card left (p. 1). Each player scores a point for each card left in their hand, so `ender` scores none; nothing is shown of the
 * hands, the points being their counts. The player on the left of the one who started this deal deals the next one and starts it, unless a total has reached 15:
 * the game is over.
 */
export function endDeal(ctx: Ctx, ender: number): void {
  const { s } = ctx
  const points = s.hands.map((hand) => handPoints(keysOf(s, hand)))
  s.scores.push(points)
  s.passes = 0
  s.turn = leftOf(s, s.starter)
  noteEvent(ctx, { kind: "end", by: playerAt(s.seats, ender), scores: [...points] })
  if (isOver(s)) noteEvent(ctx, { kind: "over", winners: winnersOf(s) })
}
