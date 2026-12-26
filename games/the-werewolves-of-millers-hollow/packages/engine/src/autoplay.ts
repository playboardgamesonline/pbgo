import { EngineError } from "@pbgo/engine-kit"
import { choose, lodge, name, ready, shoot, vote, write } from "./actions"
import { type Ctx, anyOf, close, farmers, living, open, waitingFor } from "./machine"
import { NOBODY, type State, type WerewolfStep } from "./types"

/**
 * Playing for a player who is away: what they would give up by not acting (reading "Choices not made in time"), never a choice made for them. A fallback that keeps the table moving, not an opponent (there
 * are no bots): no vote, ready to vote, no line on the wall, a player of the chain drawn, a Hunter who shoots nobody, a successor drawn, a Scapegoat who lets everybody vote, a Bailiff who gives nothing. Nobody is waited for at night: the clock ends those steps.
 */
export function autoPlay(ctx: Ctx, playerId: string, at?: number): void {
  const { s } = ctx
  if (!waitingFor(s).includes(playerId)) throw new EngineError("NOT_WAITING")
  const seat = s.seats.indexOf(playerId)
  switch (s.phase) {
    case "election":
    case "captain":
    case "vote":
      return vote(ctx, seat, NOBODY, at)
    case "debate":
      return ready(ctx, seat, at)
    case "wall":
      return write(ctx, seat, null, at)
    case "chain":
      // The chain cannot wait: a player drawn among those still standing, as the clock would
      return vote(ctx, seat, anyOf(ctx, s.standing.filter((other) => other !== seat)), at)
    case "hunter":
      return shoot(ctx, seat, NOBODY, at)
    case "succession":
      return name(ctx, seat, anyOf(ctx, living(s)), at)
    case "captainSuccession":
      return name(ctx, seat, anyOf(ctx, farmers(s)), at)
    case "scapegoat":
      return choose(ctx, seat, living(s), at)
    case "bailiff":
      return lodge(ctx, seat, null, at)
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
