import { EngineError, playerAt } from "@pbgo/engine-kit"
import { cut } from "./actions"
import { type Ctx, close, holderOf, isOver, open, placesOf, targetsOf, waitingFor } from "./machine"
import type { State, TimeBombStep } from "./types"

/**
 * Playing for an absent player: legal, deterministic and complete, with the plainest choice that keeps the table moving. The game only ever waits for the holder of the wire cutters, who cuts the first
 * face-down wire (the first place that holds one) of the first player after them clockwise who still has one. Every place is as unknown as any other, so the pick tells nothing and favours nobody. No
 * random number is drawn. Every cut reveals a wire for good, so a game always ends.
 */

/** The players a seat can cut a wire of, from the first after it clockwise (rulebook, p. 10: any other player with a face-down wire left). */
export function clockwiseTargets(s: State, seat: number): number[] {
  const n = s.seats.length
  return targetsOf(s, seat).sort((a, b) => ((a - seat + n) % n) - ((b - seat + n) % n))
}

/** The cut an absent holder makes: the seat whose wire it is and the place, or `null` once the game is over. */
export function plainestCut(s: State): { seat: number; place: number } | null {
  if (isOver(s)) return null
  const [seat] = clockwiseTargets(s, holderOf(s))
  if (seat === undefined) throw new RangeError("The other players always hold a wire to cut")
  const [place] = placesOf(s, seat)
  if (place === undefined) throw new RangeError(`Seat ${seat} can be cut and holds no wire`)
  return { seat, place }
}

export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  if (!waitingFor(s).includes(playerId)) throw new EngineError("NOT_WAITING", "The game is not waiting for this player")
  const next = plainestCut(s)
  if (next === null) throw new RangeError("A game that waits for a player is not over")
  cut(ctx, playerId, { target: playerAt(s.seats, next.seat), position: next.place })
}

/** `GAME.autoPlayStep`: the state once `playerId` has been played for, and what happened. */
export function autoPlayStep(state: State, playerId: string): TimeBombStep {
  const ctx = open(state)
  autoPlay(ctx, playerId)
  return close(ctx)
}

/** `GAME.autoPlayFor`: the state once `playerId` has been played for. */
export function autoPlayFor(state: State, playerId: string): State {
  return autoPlayStep(state, playerId).state
}
