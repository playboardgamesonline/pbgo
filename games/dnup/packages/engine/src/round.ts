import { cardOf, deal, noteEvent, playerAt, shuffle } from "@pbgo/engine-kit"
import { CATALOGUE, STAR, cardsInPlay } from "./catalogue"
import { FIRST_TOKENS, SECOND_TOKENS } from "./options"
import { type Ctx, areasOf, facesOf, handOf, hasFinished, intoHand, isOver, isRoundOver, setAt, winnersOf } from "./machine"
import type { Place } from "./types"

/** How a round goes, from the deal to its last finisher, and how a turn starts and passes. */

/**
 * A round is dealt (pp. 1–2, and the reading validated for a new round): every card of the table is gathered, wherever it lies, shuffled and dealt, all of
 * them, the same number to each player; each card comes either way up at random, and its player keeps it so (the reading validated for the deal). The cards
 * taken out at setup stay out. Nothing but the letter tokens and the rounds won carries over. The player who holds the star card begins: at two players with
 * one turn only, for their Play Area 2 (p. 2).
 */
export function startRound(ctx: Ctx): void {
  const { s } = ctx
  const n = s.seats.length
  const deck = shuffle(
    cardsInPlay(n).map((card) => s.ids[card]!),
    ctx.rng,
  )
  for (const id of deck) s.turned[cardOf(s.ids, id)] = ctx.rng() < 0.5
  s.hands = deal(deck, n, deck.length / n).hands
  s.areas = s.seats.map(() => Array.from({ length: areasOf(s) }, () => []))
  s.discard = []
  s.finishers = []
  delete s.break
  s.round += 1
  const star = s.ids[CATALOGUE.indexOf(STAR)]!
  const first = s.hands.findIndex((hand) => hand.includes(star))
  if (first < 0) throw new RangeError("The star card is dealt to a player")
  noteEvent(ctx, { kind: "round", number: s.round, first: playerAt(s.seats, first) })
  startTurn(ctx, { seat: first, area: n === 2 ? 1 : 0 })
}

/** The set at `place` goes to the discard pile, face down, if one lies there. */
export function discardSet(ctx: Ctx, place: Place): void {
  const { s } = ctx
  const set = setAt(s, place)
  if (set.length === 0) return
  noteEvent(ctx, { kind: "discard", by: playerAt(s.seats, place.seat), area: place.area, cards: facesOf(s, set) })
  s.discard = [...set, ...s.discard]
  s.areas[place.seat]![place.area] = []
}

/**
 * A turn begins (p. 1, step 1, done by the engine: the reading taken with the plan, 7): the set in front of the player, the one of the area of the turn at
 * two players (p. 2), goes to the discard pile. The player is then asked for one action.
 */
export function startTurn(ctx: Ctx, turn: Place): void {
  ctx.s.turn = { ...turn }
  discardSet(ctx, turn)
}

/**
 * A higher set of the same size beats the set at `place` (pp. 1–2): it leaves the table. Its cards go back into its owner's hand, each rotated (the golden
 * rule), unless its owner has played the last cards from their hand: then they are simply discarded (p. 2).
 */
export function beat(ctx: Ctx, place: Place): void {
  const { s } = ctx
  const set = [...setAt(s, place)]
  const owner = playerAt(s.seats, place.seat)
  const cards = facesOf(s, set)
  s.areas[place.seat]![place.area] = []
  if (hasFinished(s, place.seat)) {
    s.discard = [...set, ...s.discard]
    noteEvent(ctx, { kind: "beaten", owner, area: place.area, cards, to: "discard" })
    return
  }
  const fresh = intoHand(ctx, place.seat, set)
  noteEvent(ctx, { kind: "beaten", owner, area: place.area, cards, to: "hand", fresh }, { to: [owner], masked: { kind: "beaten", owner, area: place.area, cards, to: "hand" } })
}

/**
 * `seat` has played the last cards from their hand (p. 2). At three to five players the first wins 2 letter tokens and takes no more turns in the round, the
 * second wins 1 and the round ends at once; at two players the first wins the round. The game ends as soon as a player holds what wins, in the middle of a
 * round if need be.
 */
function finish(ctx: Ctx, seat: number): void {
  const { s } = ctx
  s.finishers.push(seat)
  const place = s.finishers.length
  const won = s.seats.length === 2 ? 1 : place === 1 ? FIRST_TOKENS : SECOND_TOKENS
  s.won[seat] = (s.won[seat] ?? 0) + won
  noteEvent(ctx, { kind: "finish", by: playerAt(s.seats, seat), place, won })
  if (isRoundOver(s)) noteEvent(ctx, { kind: "end", round: s.round, finishers: s.finishers.map((finisher) => playerAt(s.seats, finisher)) })
  if (isOver(s)) noteEvent(ctx, { kind: "over", winners: winnersOf(s) })
}

/**
 * The turn passes (p. 1: to the player on the left; p. 2 at two players). At two players a player's turn for Play Area 1 is followed by their turn for Play
 * Area 2, and that one by the other player's turn for their Play Area 1. At three to five the next seat clockwise that still holds cards plays: a player who
 * has played their last cards is passed, and their set, if it is still on the table, is discarded as their turn would have come (the reading validated for the
 * set of the first player out of cards).
 */
function passTurn(ctx: Ctx): void {
  const { s } = ctx
  const n = s.seats.length
  if (n === 2) {
    const { seat, area } = s.turn
    startTurn(ctx, area === 0 ? { seat, area: 1 } : { seat: 1 - seat, area: 0 })
    return
  }
  let seat = s.turn.seat
  for (let step = 0; step < n; step++) {
    seat = (seat + 1) % n
    if (!hasFinished(s, seat)) return startTurn(ctx, { seat, area: 0 })
    discardSet(ctx, { seat, area: 0 })
  }
  throw new RangeError("Nobody holds cards in a round that goes on")
}

/**
 * The action of the turn is done. The hand of its player is judged now (the FAQ: a set that the action sent back into their own hand keeps them in the
 * round): an empty hand makes them a finisher. Then the round goes on with the next turn, unless it is over, or the game is.
 */
export function endTurn(ctx: Ctx): void {
  const { s } = ctx
  if (handOf(s, s.turn.seat).length === 0) finish(ctx, s.turn.seat)
  if (isOver(s) || isRoundOver(s)) return
  passTurn(ctx)
}
