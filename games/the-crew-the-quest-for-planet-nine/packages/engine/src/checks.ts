import { EngineError } from "@pbgo/engine-kit"
import type { Phase, State } from "./types"

/**
 * The refusals every action shares, written once: each throws an `EngineError` (the codes are `CREW_ERROR_CODES`) before anything is changed.
 */

/** The attempt is at `phase`, or the action is refused. */
export function expectPhase(s: State, ...phases: Phase[]): void {
  if (!phases.includes(s.phase)) throw new EngineError("INVALID_PHASE", "The attempt is not at that step")
}

/** The commander does it, or the action is refused. */
export function expectCommander(s: State, seat: number): void {
  if (seat !== s.commander) throw new EngineError("NOT_YOUR_TURN", "The commander does that")
}

/** A whole number, or the action is refused as malformed. */
export function wholeNumber(value: unknown, what: string): number {
  if (typeof value !== "number" || !Number.isInteger(value)) throw new EngineError("INVALID_ACTION", `${what} is a whole number`)
  return value
}
