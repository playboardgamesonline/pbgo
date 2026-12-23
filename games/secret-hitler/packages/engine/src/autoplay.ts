import { EngineError, playerAt } from "@pbgo/engine-kit"
import { perform } from "./actions"
import { type Ctx, close, eligibleChancellors, open, powerTargets, waitingFor } from "./machine"
import type { Action, SecretHitlerStep, State } from "./types"

/**
 * Playing for an absent player: legal, deterministic and complete, with a fixed, neutral move that tells nothing of the player's role. OPEN POINT "A player who is away" (to validate):
 *
 * - a nomination: the first eligible player clockwise from the President;
 * - a vote: Nein;
 * - the President's discard, and the Chancellor's: the first Policy in the order dealt (the Chancellor enacts the other), and no veto is asked;
 * - a veto asked of an absent President: refused;
 * - a power: the first player it may choose clockwise from the President; the Policy Peek is ended.
 *
 * No random number is drawn. Nein from every absent voter fails their governments, and three failures enact a Policy, so a table of absent players still ends.
 */

/** The seats of `seats` sorted clockwise from `from`, the first after it first. */
function clockwise(s: State, from: number, seats: readonly number[]): number[] {
  const n = s.seats.length
  return [...seats].sort((a, b) => ((a - from + n) % n) - ((b - from + n) % n))
}

function firstClockwise(s: State, seats: readonly number[]): string {
  const [seat] = clockwise(s, s.president, seats)
  if (seat === undefined) throw new RangeError(`Nobody to choose in phase ${s.phase}`)
  return playerAt(s.seats, seat)
}

/** The action an absent `playerId` plays now. */
export function plainestAction(s: State, playerId: string): Action {
  switch (s.phase) {
    case "nominate":
      return { type: "nominate", playerId, chancellor: firstClockwise(s, eligibleChancellors(s)) }
    case "vote":
      return { type: "vote", playerId, ja: false }
    case "president":
      return { type: "discard", playerId, policy: s.hand[0]! }
    case "chancellor":
      return { type: "enact", playerId, policy: s.hand[1]! }
    case "veto":
      return { type: "answerVeto", playerId, agree: false }
    case "investigate":
      return { type: "investigate", playerId, target: firstClockwise(s, powerTargets(s, "investigate")) }
    case "specialElection":
      return { type: "specialElection", playerId, target: firstClockwise(s, powerTargets(s, "specialElection")) }
    case "execution":
      return { type: "execute", playerId, target: firstClockwise(s, powerTargets(s, "execution")) }
    case "peek":
      return { type: "endPeek", playerId }
    case "over":
      throw new RangeError("A game that is over waits for nobody")
  }
}

export function autoPlay(ctx: Ctx, playerId: string): void {
  if (!waitingFor(ctx.s).includes(playerId)) throw new EngineError("NOT_WAITING", "The game is not waiting for this player")
  perform(ctx, plainestAction(ctx.s, playerId))
}

/** `GAME.autoPlayStep`: the state once `playerId` has been played for, and what happened. */
export function autoPlayStep(state: State, playerId: string): SecretHitlerStep {
  const ctx = open(state)
  autoPlay(ctx, playerId)
  return close(ctx)
}

/** `GAME.autoPlayFor`: the state once `playerId` has been played for. */
export function autoPlayFor(state: State, playerId: string): State {
  return autoPlayStep(state, playerId).state
}
