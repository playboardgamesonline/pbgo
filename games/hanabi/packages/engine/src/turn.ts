import { noteEvent, playerAt } from "@pbgo/engine-kit"
import { ratingOf } from "./catalogue"
import { type Ctx, endingOf, faceOf, handOf, isOver, newHeld, othersThan, scoreOf } from "./machine"
import { playsAvalanche } from "./options"

/**
 * What ends every turn: the draw that follows a discard or a play, the last round, the end of the game and the turn passing on. The actions call them
 * once their own rule is done (`actions.ts`).
 */

/**
 * `seat` draws the top card of the draw pile without looking at it and adds it to the left end of their hand (2019 rulebook, p. 4; the reading validated
 * for the order of a hand): the other cards keep their order. With the draw pile empty, in the last round, nothing is drawn (p. 6). The draw is the one
 * private line of the log: the other players read the card, its drawer and the spectators only that a card came (pp. 2, 4).
 */
export function drawCard(ctx: Ctx, seat: number): void {
  const { s } = ctx
  const id = s.deck.shift()
  if (id === undefined) return
  handOf(s, seat).unshift(newHeld(id))
  const by = playerAt(s.seats, seat)
  noteEvent(ctx, { kind: "draw", by, card: id, face: faceOf(s, id) }, { to: othersThan(s, by), masked: { kind: "draw", by, card: id } })
}

/**
 * The turn of `seat` is over (p. 2). A turn of the last round is spent; the turn that drew the last card of the draw pile begins the last round, in which
 * every player plays once more, the next player first and the drawer last (p. 6). Then the game ends, or the turn passes to the next seat, clockwise.
 */
export function endTurn(ctx: Ctx, seat: number): void {
  const { s } = ctx
  if (!isOver(s)) {
    if (s.turnsLeft !== null) s.turnsLeft -= 1
    else if (s.deck.length === 0) {
      s.turnsLeft = s.seats.length
      noteEvent(ctx, { kind: "lastRound", by: playerAt(s.seats, seat) })
    }
  }
  const ending = endingOf(s)
  if (ending !== null) {
    const score = scoreOf(s)
    noteEvent(ctx, { kind: "end", ending, score, rating: ending === "mistakes" ? null : ratingOf(score, playsAvalanche(s.options)) })
    return
  }
  s.turn = (seat + 1) % s.seats.length
}
