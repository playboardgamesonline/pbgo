import { type StepContext, openStep } from "@pbgo/engine-kit"
import { type GameEvent, LEVELS, type PlayerState, type State } from "./types"

export type Ctx = StepContext<State, GameEvent>

export const open = (state: State): Ctx => openStep<State, GameEvent>(state)

export const isOver = (state: State): boolean => state.phase === "over"

export const levelsOf = (state: State): number => state.goal ?? LEVELS[state.players.length]!

/** The levels cleared: the one going on is not until its last card is out */
export const clearedOf = (state: State): number => (state.phase === "cleared" || (state.phase === "over" && state.lives > 0) ? state.level : state.level - 1)

export const holding = (state: State): PlayerState[] => state.players.filter(({ hand }) => hand.length > 0)

/** The lowest card in any hand. Secret: nobody is ever told */
export const lowestOf = (state: State): number => Math.min(...holding(state).map(({ hand }) => hand[0]!))

/** The hands to raise for a star: more than half of the players who still have cards */
export const handsNeeded = (state: State): number => Math.floor(holding(state).length / 2) + 1

/** Whether somebody asked for a star and is waiting for the others */
export const starAsked = (state: State): boolean => state.players.some(({ star }) => star)

/**
 * Before the cards, whoever has not laid their hand on the table yet. Then everybody who still has cards, or their answer to give about a star: there are no turns, and whose card is the lowest is what nobody may know.
 */
export function waitingFor(state: State): string[] {
  if (isOver(state) || state.phase === "cleared" || state.phase === "counting") return []
  const waited = state.phase === "focus" ? state.players.filter(({ ready }) => !ready) : holding(state).filter(({ star, against }) => !star && !against)
  return waited.map(({ id }) => id)
}

/** The levels cleared, and how much of the one going on is played */
export function progress(state: State): number {
  if (isOver(state)) return 100
  const left = state.players.reduce((sum, { hand }) => sum + hand.length, 0)
  return ((state.level - left / (state.level * state.players.length)) / levelsOf(state)) * 100
}
