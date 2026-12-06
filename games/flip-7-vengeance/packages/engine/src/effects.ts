import { noteEvent, playerAt, removeFrom } from "@pbgo/engine-kit"
import { arrive, checkBust, checkFlip7, clearForUnlucky } from "./line"
import { type Ctx, faceOf, lineOf, seatOfCard, typeOf } from "./machine"
import type { FrameOf } from "./types"

/**
 * What the Action and Modifier cards do once their holder has chosen (booklet pp. 9–12; the FAQ). New for this game: Flip 7's `giveCard` lays
 * every card it gives in a line. Here a Modifier card goes into the line it is played on, and an Action card is used once: a Just One More, a
 * Flip Four or a Steal starts a frame that `run` plays (`round.ts`), a Swap or a Discard acts at once, and each goes to the discard pile once
 * its own effect is done (point 23 of the plan).
 */

/** Cards a Flip Four makes its player take (p. 10). */
export const FLIP_FOUR = 4

/** Takes the frame of the card being settled off the stack: only the last frame can be. */
function settle(ctx: Ctx, frame: FrameOf<"resolve"> | FrameOf<"steal">): void {
  if (ctx.s.stack.at(-1) !== frame) throw new RangeError("Only the last frame can be settled")
  ctx.s.stack.pop()
}

/**
 * The holder of a Modifier card, a Just One More, a Flip Four or a Steal plays it on `targetSeat` (pp. 9, 11).
 * - A Modifier card goes into that player's line (p. 5) and counts at the end of the round (p. 12).
 * - A Just One More: the player takes the next card, then stays (p. 10).
 * - A Flip Four: the player takes the next four cards, one at a time (pp. 10–11).
 * - A Steal: the player takes a face-up card of another line (p. 10).
 */
export function playOn(ctx: Ctx, frame: FrameOf<"resolve">, targetSeat: number): void {
  const { s } = ctx
  settle(ctx, frame)
  noteEvent(ctx, { kind: "play", by: playerAt(s.seats, frame.seat), target: playerAt(s.seats, targetSeat), card: faceOf(s, frame.card) })
  const card = typeOf(s, frame.card)
  if (card.kind === "modifier") {
    lineOf(s, targetSeat).push(frame.card)
    return
  }
  if (card.kind !== "action") throw new RangeError(`The card ${frame.card} is no Action or Modifier card`)
  switch (card.effect) {
    case "just-one-more":
      s.stack.push({ kind: "more", seat: targetSeat, card: frame.card })
      return
    case "flip-four":
      s.stack.push({ kind: "flip", seat: targetSeat, card: frame.card, remaining: FLIP_FOUR, held: [] })
      return
    case "steal":
      s.stack.push({ kind: "steal", seat: targetSeat, card: frame.card })
      return
    case "swap":
    case "discard":
      throw new RangeError(`A ${card.effect} is not played on a player`)
  }
}

/**
 * The player given a Steal takes `id`, a face-up card of the line of another player who has not busted, into their own line (p. 10, open point
 * 12): the Steal goes to the discard pile once its card is taken, and a number already in their line makes them bust (FAQ).
 */
export function takeCard(ctx: Ctx, frame: FrameOf<"steal">, id: number): void {
  const { s } = ctx
  settle(ctx, frame)
  const from = seatOfCard(s, id)
  removeFrom(lineOf(s, from), id)
  lineOf(s, frame.seat).push(id)
  s.discard.unshift(frame.card)
  noteEvent(ctx, { kind: "steal", by: playerAt(s.seats, frame.seat), from: playerAt(s.seats, from), card: faceOf(s, id) })
  arrive(ctx, frame.seat, id)
}

/**
 * The holder of a Swap exchanges `a` and `b`, face-up cards of two different lines of players who have not busted: each takes the other's place
 * (p. 10). Both lines got a card: the Unlucky 7 first, then the busts (FAQ: one player can bust, or both), then a Flip 7.
 */
export function swapCards(ctx: Ctx, frame: FrameOf<"resolve">, a: number, b: number): void {
  const { s } = ctx
  settle(ctx, frame)
  const seatA = seatOfCard(s, a)
  const seatB = seatOfCard(s, b)
  const lineA = lineOf(s, seatA)
  const lineB = lineOf(s, seatB)
  lineA[lineA.indexOf(a)] = b
  lineB[lineB.indexOf(b)] = a
  s.discard.unshift(frame.card)
  noteEvent(ctx, { kind: "swap", by: playerAt(s.seats, frame.seat), cards: [faceOf(s, a), faceOf(s, b)], players: [playerAt(s.seats, seatA), playerAt(s.seats, seatB)] })
  clearForUnlucky(ctx, seatA, b)
  clearForUnlucky(ctx, seatB, a)
  checkBust(ctx, seatA, b)
  checkBust(ctx, seatB, a)
  if (!checkFlip7(ctx, seatA)) checkFlip7(ctx, seatB)
}

/** The holder of a Discard sends `id`, a card of the line of a player who has not busted, their own included, to the discard pile (p. 10). */
export function discardCard(ctx: Ctx, frame: FrameOf<"resolve">, id: number): void {
  const { s } = ctx
  settle(ctx, frame)
  const from = seatOfCard(s, id)
  removeFrom(lineOf(s, from), id)
  s.discard = [frame.card, id, ...s.discard]
  noteEvent(ctx, { kind: "remove", by: playerAt(s.seats, frame.seat), from: playerAt(s.seats, from), card: faceOf(s, id) })
}
