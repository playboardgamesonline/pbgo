import { type StepContext, openStep, pendingSubmissions, startTimer } from "@pbgo/engine-kit"
import { ROUNDS } from "./options"
import { type Card, CARD_COLORS, type GameEvent, MAX_VALUE, type State } from "./types"

/** What every rule is written with: the copy of the state a step works on, and the questions asked of a state. */

/** What a step works on (`StepContext`): `s` is a copy of the state, to mutate freely, `rng` the stream of the game and `events` what happened so far. */
export type Ctx = StepContext<State, GameEvent>

export const open = (state: State): Ctx => openStep<State, GameEvent>(state)

export const DECK: readonly Card[] = CARD_COLORS.flatMap((color) => Array.from({ length: MAX_VALUE }, (_, i) => ({ id: `${color}-${i + 1}`, color, value: i + 1 })))

/** Ids of the players in seat order: the order of every list of players the engine builds (an object's keys do not keep it in the stored state) */
export const seatsOf = (state: State): string[] => state.players.map((player) => player.id)

export const isOver = (state: State): boolean => state.phase === "over"

/** The rounds of this game: those of the speed of its table, or the rulebook's */
export const roundsOf = (state: State): number => state.goal ?? ROUNDS

/** The cards dealt to each player: the option, or what the deck holds for them all */
export const handSizeOf = (state: State): number => Math.min(state.options.handSize, Math.floor(DECK.length / state.players.length))

/** Public: who the game waits for. Never drop a player from it when that would reveal something hidden. */
export function waitingFor(state: State): string[] {
  if (state.phase === "bidding") return pendingSubmissions(state.bids, seatsOf(state))
  if (state.phase === "playing") return [state.players[state.activePlayer]!.id]
  return []
}

/** How far the game has come, from 0 to 100: the rounds played, and the share of this round's cards that have been played */
export function progress(state: State): number {
  const size = handSizeOf(state)
  const inHand = state.players.reduce((n, j) => n + j.hand.length, 0)
  return ((state.round - 1 + 1 - inHand / (size * state.players.length)) / roundsOf(state)) * 100
}

/** What a step is, for the clock: while it stays the same the clock runs on, and when it changes the clock of the new step starts (a bid in the simultaneous step does not start the clock of the others, a card played does) */
const stepKey = (state: State) => `${state.phase}:${state.round}:${state.phase === "playing" ? state.activePlayer : ""}:${state.trick.length}`

/**
 * Runs `play`, then sets the clock of the step the game is on (the option `turnSeconds`): the clock of the step that was running goes on while the step is the same, a new step starts its clock at `at`, the time of the move, and a game that is over
 * has none. Nobody told the time (`at` absent, a test or a debug command): a new step has no clock rather than one that began in 1970.
 */
export function clocked(ctx: Ctx, at: number | undefined, play: () => void): void {
  const { s } = ctx
  const before = stepKey(s)
  play()
  const seconds = s.options.turnSeconds
  if (seconds <= 0 || isOver(s) || s.phase === "between") s.timer = null
  else if (before !== stepKey(s)) s.timer = at === undefined ? null : startTimer(at, seconds)
}
