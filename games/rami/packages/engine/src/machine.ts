import { type StepContext, openStep, startTimer } from "@pbgo/engine-kit"
import { type Card, COPIES, type GameEvent, JOKERS, RANKS, type State, SUITS } from "./types"

export type Ctx = StepContext<State, GameEvent>

export const open = (state: State): Ctx => openStep<State, GameEvent>(state)

const COPY = ["a", "b"] as const

/** The 108 cards: two 52-card decks and four jokers, two black and two red */
export const FULL_DECK: readonly Card[] = [
  ...COPY.slice(0, COPIES).flatMap((copy) => SUITS.flatMap((suit) => RANKS.map((rank) => ({ id: `${suit}-${rank}-${copy}`, face: `${suit}-${rank}`, suit, rank })))),
  ...Array.from({ length: JOKERS }, (_, i) => ({ id: `joker-${i + 1}`, face: i % 2 === 0 ? "joker-black" : "joker-red", suit: null, rank: null })),
]

export const seatsOf = (state: State): string[] => state.players.map((player) => player.id)

export const isOver = (state: State): boolean => state.phase === "over"

export function waitingFor(state: State): string[] {
  // nobody between two rounds: the clock of the break deals the next one
  if (state.phase === "over" || state.phase === "between") return []
  return [state.players[state.activePlayer]!.id]
}

export const totalOf = (penalties: readonly number[]): number => penalties.reduce((a, b) => a + b, 0)

/** How far the game has come: the highest total over the target */
export function progress(state: State): number {
  if (isOver(state)) return 100
  return Math.min(99, (Math.max(0, ...state.players.map((player) => totalOf(player.penalties))) / state.options.target) * 100)
}

const stepKey = (state: State) => `${state.round}:${state.activePlayer}:${state.turnStep}`

/** Runs `play`, then sets the clock of the turn (the option `turnSeconds`): it runs from the draw to the discard */
export function clocked(ctx: Ctx, at: number | undefined, play: () => void): void {
  const { s } = ctx
  const before = stepKey(s)
  play()
  const seconds = s.options.turnSeconds
  if (seconds <= 0 || isOver(s) || s.phase === "between") s.timer = null
  else if (before !== stepKey(s) && s.turnStep === "draw") s.timer = at === undefined ? null : startTimer(at, seconds)
}

/** A hand in the order a player reads it: the suits black and red in turn, each from the 2 to the ace, the jokers last */
export function sortHand(hand: readonly Card[]): Card[] {
  const key = (card: Card) => (card.suit === null ? 100 : SUITS.indexOf(card.suit) * 20 + card.rank!)
  return [...hand].sort((a, b) => key(a) - key(b) || a.id.localeCompare(b.id))
}
