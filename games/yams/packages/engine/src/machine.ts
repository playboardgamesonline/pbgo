import { type StepContext, openStep, startTimer } from "@pbgo/engine-kit"
import { CATEGORIES, type GameEvent, ROUNDS, type State } from "./types"

export type Ctx = StepContext<State, GameEvent>

export const open = (state: State): Ctx => openStep<State, GameEvent>(state)

export const seatsOf = (state: State): string[] => state.players.map((player) => player.id)

export const isOver = (state: State): boolean => state.phase === "over"

export function waitingFor(state: State): string[] {
  if (state.phase === "over") return []
  return [state.players[state.activePlayer]!.id]
}

/** How far the game has come: the boxes filled over all the boxes */
export function progress(state: State): number {
  if (isOver(state)) return 100
  const filled = state.players.reduce((n, player) => n + player.scores.filter((score) => score !== null).length, 0)
  return Math.min(99, (filled / (state.players.length * ROUNDS)) * 100)
}

export const emptySheet = () => CATEGORIES.map(() => null)

const stepKey = (state: State) => `${state.phase}:${state.round}:${state.activePlayer}:${state.rolls}`

/** Runs `play`, then sets the clock of the step the game is on (the option `turnSeconds`) */
export function clocked(ctx: Ctx, at: number | undefined, play: () => void): void {
  const { s } = ctx
  const before = stepKey(s)
  play()
  const seconds = s.options.turnSeconds
  if (seconds <= 0 || isOver(s)) s.timer = null
  else if (before !== stepKey(s)) s.timer = at === undefined ? null : startTimer(at, seconds)
}
