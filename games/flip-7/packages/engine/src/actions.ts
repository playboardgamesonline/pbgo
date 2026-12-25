import { type SentAction, EngineError, noteEvent, playerAt, seatOf } from "@pbgo/engine-kit"
import { type Ctx, lineOf, refuse, roundScore, targetsOf } from "./machine"
import { giveCard, receive, run, startRound } from "./round"
import type { Action, FrameOf, State } from "./types"

/**
 * What a player does, one function per action. Every one of them checks what it is given before it changes anything and throws an
 * `EngineError` (the codes are `FLIP7_ERROR_CODES`): `step` works on a copy, so a refusal leaves the state as it was.
 */

/** The turn of `by`, which has not acted yet. */
function turnOf(s: State, by: string): FrameOf<"turn"> {
  const frame = s.stack.at(-1)
  if (frame?.kind !== "turn" || frame.acted || playerAt(s.seats, frame.seat) !== by) throw refuse("hit or stay")
  return frame
}

/** `by` hits: a card is turned over in front of them, which ends their turn unless it sets off a Freeze, a Flip Three or a Second Chance to give. */
export function hit(ctx: Ctx, by: string): void {
  const frame = turnOf(ctx.s, by)
  frame.acted = true
  receive(ctx, frame.seat, { how: "hit" })
  run(ctx)
}

/** `by` stays: the cards in front of them are banked and they leave the round. They need at least one card. */
export function stay(ctx: Ctx, by: string): void {
  const { s } = ctx
  const frame = turnOf(s, by)
  if (lineOf(s, frame.seat).length === 0) throw new EngineError("CANNOT_STAY", "You have no card in front of you: hit")
  s.status[frame.seat] = "stayed"
  frame.acted = true
  noteEvent(ctx, { kind: "stay", by, points: roundScore(s, frame.seat) })
  run(ctx)
}

/** `by` gives the action card they hold to `target`. */
export function chooseTarget(ctx: Ctx, by: string, target: unknown): void {
  const { s } = ctx
  const frame = s.stack.at(-1)
  if (frame?.kind !== "target" || playerAt(s.seats, frame.seat) !== by) throw refuse("choose a target")
  const seat = typeof target === "string" ? seatOf(s.seats, target) : -1
  if (seat < 0 || !targetsOf(s, frame).includes(seat)) throw new EngineError("INVALID_TARGET", "That player cannot get this card")
  giveCard(ctx, frame, seat)
  run(ctx)
}

/** The dealer deals the next round: for a round that ended with no clock. */
export function dealRound(ctx: Ctx, by: string): void {
  const { s } = ctx
  if (s.stack.length > 0 || s.break || playerAt(s.seats, s.dealer) !== by) throw refuse("deal")
  startRound(ctx)
}

/** The rules of an action. The flow of the kit (`flow.ts`) has checked that the game is not over, that the action is well formed, and that the game waits for its player. */
export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { s } = ctx
  const { playerId: by, type } = action
  const top = s.stack.at(-1)
  switch (type) {
    case "hit":
      if (top?.kind !== "turn") throw refuse("hit")
      hit(ctx, by)
      return
    case "stay":
      if (top?.kind !== "turn") throw refuse("stay")
      stay(ctx, by)
      return
    case "target":
      if (top?.kind !== "target") throw refuse("choose a target")
      chooseTarget(ctx, by, action.target)
      return
    case "deal":
      if (top !== undefined) throw refuse("deal")
      dealRound(ctx, by)
      return
  }
}

/** To stay, or to give an action card, may be taken back while the round goes on and as long as it turned no card over. */
export function takeBack(before: State, action: Action, after: State): boolean {
  return (action.type === "stay" || action.type === "target") && after.stack.length > 0 && after.rng === before.rng && after.deck.length === before.deck.length
}
