import { EngineError, nextSeat, playerAt } from "@pbgo/engine-kit"
import { chooseTarget, dealRound, hit, stay } from "./actions"
import { type Ctx, canStay, close, open, targetsOf, waitingFor } from "./machine"
import type { FrameOf, State, VengeanceStep } from "./types"

/**
 * Who gets the card an absent player holds: the next player clockwise who can get it, the holder last, as Flip 7 gives a Flip Three. Nothing is
 * hidden and no randomness is needed, so the choice is plain and always the same.
 */
function targetFor(s: State, frame: FrameOf<"resolve">): number {
  const targets = targetsOf(s, frame)
  const first = nextSeat(s.seats.length, frame.seat, (seat) => !targets.includes(seat))
  if (first === null) throw new RangeError("A card nobody can get is settled by the engine, not by a player")
  return first
}

/**
 * Plays the current step for `playerId`, who is absent (Flip 7's `autoplay.ts`). Legal and complete: the step is over when this returns.
 * - turn: they stay when they may, else they hit
 * - a card to play: see `targetFor`
 * - between two rounds: they deal
 * `NOT_WAITING` when the game is not waiting for them.
 */
export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  if (!waitingFor(s).includes(playerId)) throw new EngineError("NOT_WAITING", "The game is not waiting for this player")
  const top = s.stack.at(-1)
  if (top === undefined) {
    dealRound(ctx, playerId)
    return
  }
  if (top.kind === "turn") {
    if (canStay(s, top.seat)) stay(ctx, playerId)
    else hit(ctx, playerId)
    return
  }
  if (top.kind === "resolve") {
    chooseTarget(ctx, playerId, playerAt(s.seats, targetFor(s, top)))
    return
  }
  throw new RangeError("The round is not settled")
}

/** `GAME.autoPlayStep`: the state once `playerId` has been played for, and what happened. */
export function autoPlayStep(state: State, playerId: string): VengeanceStep {
  const ctx = open(state)
  autoPlay(ctx, playerId)
  return close(ctx)
}

/** `GAME.autoPlayFor`: the state once `playerId` has been played for. */
export function autoPlayFor(state: State, playerId: string): State {
  return autoPlayStep(state, playerId).state
}
