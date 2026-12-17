import { EngineError } from "@pbgo/engine-kit"
import { name, ready, shoot, vote } from "./actions"
import { type Ctx, close, living, open, waitingFor } from "./machine"
import { NOBODY, type State, type WerewolfStep } from "./types"

/**
 * Playing for a player who is away: what they would give up by not acting (reading "Choices not made in time"), never a choice made for them. A fallback that keeps the table moving, not an opponent (there
 * are no bots): no vote, ready to vote, a Hunter who shoots nobody, a successor drawn. Nobody is waited for at night: the clock ends those steps.
 */
export function autoPlay(ctx: Ctx, playerId: string, at?: number): void {
  const { s } = ctx
  if (!waitingFor(s).includes(playerId)) throw new EngineError("NOT_WAITING")
  const seat = s.seats.indexOf(playerId)
  switch (s.phase) {
    case "election":
    case "vote":
      return vote(ctx, seat, NOBODY, at)
    case "debate":
      return ready(ctx, seat, at)
    case "hunter":
      return shoot(ctx, seat, NOBODY, at)
    case "succession": {
      const alive = living(s)
      return name(ctx, seat, alive[Math.floor(ctx.rng() * alive.length)]!, at)
    }
    default:
      throw new EngineError("NOT_WAITING")
  }
}

export function autoPlayStep(state: State, playerId: string, at?: number): WerewolfStep {
  const ctx = open(state)
  autoPlay(ctx, playerId, at)
  return close(ctx)
}

export const autoPlayFor = (state: State, playerId: string, at?: number): State => autoPlayStep(state, playerId, at).state
