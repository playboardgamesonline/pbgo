import { type StepContext, openStep, startTimer } from "@pbgo/engine-kit"
import { type Card, type GameEvent, RANKS, type State, SUITS, type Suit, type Team } from "./types"

export type Ctx = StepContext<State, GameEvent>

export const open = (state: State): Ctx => openStep<State, GameEvent>(state)

export const cardId = (suit: Suit, rank: number) => `${suit}-${rank}`

export const FULL_DECK: readonly Card[] = SUITS.flatMap((suit) => RANKS.map((rank) => ({ id: cardId(suit, rank), suit, rank })))

/** The trumps from the highest: jack, nine, ace, ten, king, queen, eight, seven */
export const TRUMP_ORDER = [11, 9, 14, 10, 13, 12, 8, 7] as const
/** The other suits from the highest: ace, ten, king, queen, jack, nine, eight, seven */
export const PLAIN_ORDER = [14, 10, 13, 12, 11, 9, 8, 7] as const

const TRUMP_POINTS: Record<number, number> = { 11: 20, 9: 14, 14: 11, 10: 10, 13: 4, 12: 3, 8: 0, 7: 0 }
const PLAIN_POINTS: Record<number, number> = { 14: 11, 10: 10, 13: 4, 12: 3, 11: 2, 9: 0, 8: 0, 7: 0 }

/** The points of every card of a round (152) and of the last trick (10) */
export const CARD_POINTS = 152
export const LAST_TRICK = 10
export const ROUND_POINTS = CARD_POINTS + LAST_TRICK
/** What a team that takes every trick scores, instead of the 162 */
export const CAPOT = 252
export const BELOTE = 20
export const TRICKS = 8

export const pointsOf = (card: Card, trump: Suit | null): number => (card.suit === trump ? TRUMP_POINTS[card.rank]! : PLAIN_POINTS[card.rank]!)

/** How strong a card is in its suit: the higher, the stronger */
export const powerOf = (card: Card, trump: Suit | null): number => {
  const order: readonly number[] = card.suit === trump ? TRUMP_ORDER : PLAIN_ORDER
  return order.length - order.indexOf(card.rank)
}

export const teamOf = (seat: number): Team => (seat % 2) as Team

export const seatsOf = (state: State): string[] => state.players.map((player) => player.id)

export const isOver = (state: State): boolean => state.phase === "over"

export function waitingFor(state: State): string[] {
  // nobody between two rounds: the clock of the break deals the next one
  if (state.phase === "over" || state.phase === "between") return []
  return [state.players[state.activePlayer]!.id]
}

export const totalsOf = (state: State): [number, number] => [0, 1].map((t) => state.teams[t]!.pointsPerRound.reduce((a, b) => a + b, 0)) as [number, number]

/** How far the game has come: the higher total over the target */
export function progress(state: State): number {
  if (isOver(state)) return 100
  return Math.min(99, (Math.max(0, ...totalsOf(state)) / state.options.target) * 100)
}

const stepKey = (state: State) => `${state.phase}:${state.round}:${state.activePlayer}:${state.trick.length}:${state.bidTurn}`

/** Runs `play`, then sets the clock of the step the game is on (the option `turnSeconds`) */
export function clocked(ctx: Ctx, at: number | undefined, play: () => void): void {
  const { s } = ctx
  const before = stepKey(s)
  play()
  const seconds = s.options.turnSeconds
  if (seconds <= 0 || isOver(s) || s.phase === "between") s.timer = null
  else if (before !== stepKey(s)) s.timer = at === undefined ? null : startTimer(at, seconds)
}

/** A hand in the order a player reads it: the suits black and red in turn, the trumps first once they are known, each suit from its strongest card */
export function sortHand(hand: Card[], trump: Suit | null): Card[] {
  const suitRank = (suit: Suit) => (suit === trump ? -1 : SUITS.indexOf(suit))
  return [...hand].sort((a, b) => suitRank(a.suit) - suitRank(b.suit) || powerOf(b, trump) - powerOf(a, trump))
}
