import { type StepContext, openStep, startTimer } from "@pbgo/engine-kit"
import { type Card, type GameEvent, RANKS, type State, SUITS, TRUMPS } from "./types"

export type Ctx = StepContext<State, GameEvent>

export const open = (state: State): Ctx => openStep<State, GameEvent>(state)

/** The 78 cards: the four suits, the 21 trumps and the excuse */
export const FULL_DECK: readonly Card[] = [
  ...SUITS.flatMap((suit) => RANKS.map((rank) => ({ id: `${suit}-${rank}`, suit, rank }))),
  ...Array.from({ length: TRUMPS }, (_, i) => ({ id: `trump-${i + 1}`, suit: "trump" as const, rank: i + 1 })),
  { id: "excuse", suit: "excuse", rank: 0 },
]

/** The three bouts: the 21, the petit (the 1 of trumps) and the excuse */
export const isBout = (card: Card): boolean => card.suit === "excuse" || (card.suit === "trump" && (card.rank === 1 || card.rank === TRUMPS))

/** What a card counts, in half points (91 points in all, 182 halves): a bout or a king 4.5, a queen 3.5, a knight 2.5, a jack 1.5, any other card 0.5 */
export function halvesOf(card: Card): number {
  if (isBout(card)) return 9
  if (card.suit === "trump") return 1
  return card.rank === 14 ? 9 : card.rank === 13 ? 7 : card.rank === 12 ? 5 : card.rank === 11 ? 3 : 1
}

/** The points the taker's side needs, by the number of bouts it holds */
export const NEEDED = [56, 51, 41, 36] as const

/** How many cards each player is dealt and how many go to the chien */
export const DEAL: Record<number, { hand: number; chien: number }> = { 3: { hand: 24, chien: 6 }, 4: { hand: 18, chien: 6 }, 5: { hand: 15, chien: 3 } }

export const seatsOf = (state: State): string[] => state.players.map((player) => player.id)

export const isOver = (state: State): boolean => state.phase === "over"

export function waitingFor(state: State): string[] {
  // nobody between two rounds: the clock of the break deals the next one
  if (state.phase === "over" || state.phase === "between") return []
  return [state.players[state.activePlayer]!.id]
}

export const totalOf = (scores: readonly number[]): number => scores.reduce((a, b) => a + b, 0)

/** How far the game has come: the rounds scored over the rounds of the game */
export function progress(state: State): number {
  if (isOver(state)) return 100
  return Math.min(99, ((state.players[0]?.scores.length ?? 0) / state.options.rounds) * 100)
}

const stepKey = (state: State) => `${state.phase}:${state.round}:${state.activePlayer}:${state.trick.length}`

/** Runs `play`, then sets the clock of the step the game is on (the option `turnSeconds`) */
export function clocked(ctx: Ctx, at: number | undefined, play: () => void): void {
  const { s } = ctx
  const before = stepKey(s)
  play()
  const seconds = s.options.turnSeconds
  if (seconds <= 0 || isOver(s) || s.phase === "between") s.timer = null
  else if (before !== stepKey(s)) s.timer = at === undefined ? null : startTimer(at, seconds)
}

const ORDER = ["trump", ...SUITS, "excuse"] as const

/** A hand in the order a player reads it: the trumps, then the suits black and red in turn, each from its highest card, the excuse last */
export function sortHand(hand: readonly Card[]): Card[] {
  return [...hand].sort((a, b) => ORDER.indexOf(a.suit) - ORDER.indexOf(b.suit) || b.rank - a.rank)
}
