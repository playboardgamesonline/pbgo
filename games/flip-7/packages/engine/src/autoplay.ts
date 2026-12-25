import { nextSeat, playerAt } from "@pbgo/engine-kit"
import { chooseTarget, dealRound, hit, stay } from "./actions"
import { type Ctx, effectOf, lineOf, targetsOf } from "./machine"
import type { FrameOf, State } from "./types"

/**
 * Who gets the card an absent player holds: nothing is hidden and no randomness is needed, so the choice is plain and always the same.
 * A Freeze freezes them (they bank, and stop holding the table up); a Flip Three and a Second Chance go to the next player who can get
 * it, clockwise.
 */
function targetFor(s: State, frame: FrameOf<"target">): number {
  const targets = targetsOf(s, frame)
  if (effectOf(s, frame.card) === "freeze" && targets.includes(frame.seat)) return frame.seat
  // clockwise from the holder, the holder itself last
  const first = nextSeat(s.seats.length, frame.seat, (seat) => !targets.includes(seat))
  if (first === null) throw new RangeError("A card nobody can get is settled by the engine, not by a player")
  return first
}

/**
 * Plays the current step for `playerId`, who is absent. Legal and complete: the step is over when this returns.
 * - turn: they stay (they bank what they have) or, with nothing in front of them, hit
 * - an action card to give: see `targetFor`
 * - between two rounds: they deal
 */
export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  const top = s.stack.at(-1)
  if (top === undefined) {
    dealRound(ctx, playerId)
    return
  }
  if (top.kind === "turn") {
    if (lineOf(s, top.seat).length > 0) stay(ctx, playerId)
    else hit(ctx, playerId)
    return
  }
  if (top.kind === "target") {
    chooseTarget(ctx, playerId, playerAt(s.seats, targetFor(s, top)))
    return
  }
  throw new RangeError("The round is not settled")
}
