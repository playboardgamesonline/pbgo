import { EngineError } from "@pbgo/engine-kit"
import { discard, play } from "./actions"
import { type Ctx, canDiscard, close, handOf, open, waitingFor } from "./machine"
import type { HanabiStep, State } from "./types"

/**
 * Plays the turn of `playerId`, who is away: legal, complete and deterministic, with no random number. While the lid has room they discard the card at
 * the right end of their hand, the one that came first; with the 8 blue tokens in the lid they play the card at its left end. `NOT_WAITING` when the game
 * does not wait for them.
 */
export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  if (!waitingFor(s).includes(playerId)) throw new EngineError("NOT_WAITING", "The game is not waiting for this player")
  const hand = handOf(s, s.turn)
  if (canDiscard(s)) discard(ctx, playerId, { card: hand.at(-1)!.id })
  else play(ctx, playerId, { card: hand[0]!.id })
}

/** `GAME.autoPlayStep`: the state once `playerId` has been played for, and what happened. */
export function autoPlayStep(state: State, playerId: string): HanabiStep {
  const ctx = open(state)
  autoPlay(ctx, playerId)
  return close(ctx)
}

/** `GAME.autoPlayFor`: the state once `playerId` has been played for. */
export function autoPlayFor(state: State, playerId: string): State {
  return autoPlayStep(state, playerId).state
}
