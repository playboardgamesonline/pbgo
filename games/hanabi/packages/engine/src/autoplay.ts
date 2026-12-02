import { EngineError, playerAt } from "@pbgo/engine-kit"
import { clue, discard, play } from "./actions"
import { type Ctx, canDiscard, close, handOf, isTouched, open, provenPlayable, valueOf, waitingFor } from "./machine"
import type { HanabiStep, State } from "./types"

/**
 * Plays the turn of `playerId`, who is away: legal, complete, never a mistake, and deterministic, with no random number. It is a fallback that keeps the
 * table moving, not a player: it reads only what the information told of their cards (the notes, whether the table shows them or not), as its player would.
 * - A card of their hand that the notes prove playable (every face it can still be fits its firework), the leftmost: they play it.
 * - Else, while the lid has room, they discard the rightmost card of their hand that no information pointed out, else the rightmost card.
 * - Else, the 8 blue tokens being in the lid, they tell the next player the value of the rightmost card of that player's hand.
 *
 * `NOT_WAITING` when the game does not wait for them.
 */
export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  if (!waitingFor(s).includes(playerId)) throw new EngineError("NOT_WAITING", "The game is not waiting for this player")
  const hand = handOf(s, s.turn)
  const proven = hand.find((card) => provenPlayable(s, card))
  if (proven !== undefined) return play(ctx, playerId, { card: proven.id })
  if (canDiscard(s)) {
    const untouched = hand.filter((card) => !isTouched(card))
    return discard(ctx, playerId, { card: (untouched.at(-1) ?? hand.at(-1)!).id })
  }
  const next = (s.turn + 1) % s.seats.length
  clue(ctx, playerId, { target: playerAt(s.seats, next), value: valueOf(s, handOf(s, next).at(-1)!.id) })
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
