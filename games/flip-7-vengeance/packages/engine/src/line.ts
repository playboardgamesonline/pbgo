import { noteEvent, playerAt } from "@pbgo/engine-kit"
import { isSpecial } from "./catalogue"
import { type Ctx, faceOf, facesOf, isOver, lineOf, lineTypes, roundScore, typeOf, winnersOf } from "./machine"
import { isBust, isFlip7 } from "./scoring"
import type { Frame, FrameOf, Status } from "./types"

/**
 * A card that comes to a line, and the end of the round it can bring. Whatever way a Number card comes to a line (dealt, hit, forced by a Just
 * One More or a Flip Four, stolen, swapped in), the line is looked at in the same order: the Unlucky 7 first, then a bust, then a Flip 7.
 * Flip 7's `round.ts` does the last two for a card drawn; here a card also moves from line to line.
 */

/**
 * The Unlucky 7 has just come to the line of `seat`: every other Number and Modifier card of the line goes to the discard pile, and the Unlucky 7
 * stays alone, so that its player does not bust on it, even with a 7 in the line (p. 8). During a Flip Four the cards set aside are not in the
 * line and stay set aside (open point 13).
 */
export function clearForUnlucky(ctx: Ctx, seat: number, id: number): void {
  const { s } = ctx
  if (!isSpecial(typeOf(s, id), "unlucky-7")) return
  const others = lineOf(s, seat).filter((other) => other !== id)
  if (others.length === 0) return
  s.lines[seat] = [id]
  s.discard = [...others, ...s.discard]
  noteEvent(ctx, { kind: "unlucky", by: playerAt(s.seats, seat), cards: facesOf(s, others) })
}

/** Two Number cards of one number bust the line of `seat` (pp. 1, 3; FAQ: however the second one came), the Lucky 13 and its other 13 aside (p. 9). Gives whether it busted. */
export function checkBust(ctx: Ctx, seat: number, id: number): boolean {
  const { s } = ctx
  if (s.status[seat] === "busted" || !isBust(lineTypes(s, seat))) return false
  s.status[seat] = "busted"
  s.stats[seat]!.busts += 1
  noteEvent(ctx, { kind: "bust", by: playerAt(s.seats, seat), card: faceOf(s, id) })
  return true
}

/** Seven Number cards in the line of `seat` make a Flip 7: the round ends at once, whether its player is active or has stayed (pp. 1, 4; open point 9). Gives whether it did. */
export function checkFlip7(ctx: Ctx, seat: number): boolean {
  const { s } = ctx
  if (s.status[seat] === "busted" || !isFlip7(lineTypes(s, seat))) return false
  s.stats[seat]!.flip7 += 1
  noteEvent(ctx, { kind: "flip7", by: playerAt(s.seats, seat) })
  endRound(ctx)
  return true
}

/** `id` has just come to the line of `seat`: the Unlucky 7, then a bust, then a Flip 7. */
export function arrive(ctx: Ctx, seat: number, id: number): void {
  clearForUnlucky(ctx, seat, id)
  if (!checkBust(ctx, seat, id)) checkFlip7(ctx, seat)
}

/** A card with nothing it can do goes to the discard pile, with no effect (p. 11, open point 10). */
export function discardUnused(ctx: Ctx, frame: FrameOf<"resolve"> | FrameOf<"steal">): void {
  const { s } = ctx
  if (s.stack.at(-1) !== frame) throw new RangeError("Only the last frame can be settled")
  s.stack.pop()
  s.discard.unshift(frame.card)
  noteEvent(ctx, { kind: "discarded", by: playerAt(s.seats, frame.seat), cards: [faceOf(s, frame.card)] })
}

/** The cards a frame holds: what it sends to the discard pile when the round ends while it is still in play. */
function heldBy(frame: Frame): number[] {
  switch (frame.kind) {
    case "resolve":
    case "steal":
      return [frame.card]
    case "more":
      return frame.card === null ? [] : [frame.card]
    case "flip":
      return [...(frame.card === null ? [] : [frame.card]), ...frame.held]
    default:
      return []
  }
}

/**
 * The round is over: everybody still in scores what they hold (the other players of a Flip 7 as if they had stayed, open point 16), the cards
 * still in play go to the discard pile (open point 14; Flip 7 lays them in the lines, where a Modifier card would count), the points are written
 * down and the deck is handed to the player on the left.
 */
export function endRound(ctx: Ctx): void {
  const { s } = ctx
  s.discard = [...s.stack.flatMap(heldBy), ...s.discard]
  s.stack = []
  s.status = s.status.map((status): Status => (status === "active" ? "stayed" : status))
  const scores = s.seats.map((_, seat) => roundScore(s, seat))
  s.rounds.push(scores)
  s.dealer = (s.dealer + 1) % s.seats.length
  noteEvent(ctx, { kind: "end", scores })
  if (isOver(s)) noteEvent(ctx, { kind: "over", winners: winnersOf(s) })
}
