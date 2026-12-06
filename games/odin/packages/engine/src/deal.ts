import { EngineError, deal, issueIds, noteEvent, playerAt, shuffle, startBreak } from "@pbgo/engine-kit"
import { HAND_SIZE } from "./catalogue"
import { type Ctx, cardsInPlay, dealNumber, enderOf, isOver, keysOf, leftOf, placerOf, winnersOf } from "./machine"
import { handPoints } from "./scoring"
import { COUNT_SECONDS } from "./types"

/** How a deal goes, from the shuffle to the points (rulebook, p. 1). */

/**
 * A deal is dealt: every card in play is gathered (the cards set aside and the discard included, the colours out at two players left out), shuffled, and nine are
 * dealt to each player; the rest is set aside face down, out of play until the next deal (27 at three players, 18 at four, 9 at five, none at six, 18 at two). The
 * cards are shuffled from the order of the catalogue, so where they lay before tells nothing. `starter` starts the deal: they lead its first round.
 *
 * Every deal after the first gives every card a new id: the move that ends a deal deals the next one too, and the log of that move names by their ids the cards just
 * played, which the new deal puts in hidden hands. With new ids, what the log said of a card tells nothing of where it lies now.
 */
export function startDeal(ctx: Ctx, starter: number): void {
  const { s } = ctx
  let cards = cardsInPlay(s)
  if (s.scores.length > 0) {
    const fresh = issueIds(s.ids.length, ctx.rng)
    const renamed = new Map(s.ids.map((id, i) => [id, fresh[i]!]))
    cards = cards.map((id) => renamed.get(id)!)
    s.ids = fresh
  }
  const { hands, pile } = deal(shuffle(cards, ctx.rng), s.seats.length, HAND_SIZE)
  s.hands = hands
  s.aside = pile
  s.middle = []
  s.discard = []
  s.passes = 0
  delete s.break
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
 * hands, the points being their counts. Unless a total has reached 15 (the game is over), the next deal follows (`rest`): the player on the left of the one who
 * started this deal starts it. Nobody presses anything between two deals: the clock of the break deals.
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

/**
 * What follows the deal that just ended, in the step that ended it at the time `at`: the break between two deals (`startBreak`: the count the board plays, then the time to read it), which the clock ends by dealing. A step with no time
 * (a test, a debug command) deals the next deal at once. Nothing while a deal goes on, once the game is over, and for a break that runs already.
 */
export function rest(ctx: Ctx, at: number | undefined): void {
  const { s } = ctx
  if (s.break || isOver(s) || enderOf(s) === null) return
  const timer = startBreak(at, COUNT_SECONDS)
  if (timer) s.break = timer
  else startDeal(ctx, s.turn)
}

/** The break is over: the clock deals the next deal. */
export function nextDeal(ctx: Ctx): void {
  const { s } = ctx
  if (isOver(s)) throw new EngineError("GAME_OVER", "The game is over")
  if (enderOf(s) === null) throw new EngineError("INVALID_PHASE", "The deal is not over")
  startDeal(ctx, s.turn)
}
