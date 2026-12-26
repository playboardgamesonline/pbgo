import { type StepContext, openStep, pendingSubmissions, startTimer } from "@pbgo/engine-kit"
import { type Card, type GameEvent, type PassDirection, RANKS, type State, SUITS, type Suit } from "./types"

export type Ctx = StepContext<State, GameEvent>

export const open = (state: State): Ctx => openStep<State, GameEvent>(state)

export const QUEEN_OF_SPADES = "spades-12"
export const TWO_OF_CLUBS = "clubs-2"
export const PASS_SIZE = 3
/** Every heart and the queen of spades: what shooting the moon takes */
export const MOON_POINTS = 26

export const cardId = (suit: Suit, rank: number) => `${suit}-${rank}`

/** The cards taken out so that the deck shares out evenly: never the two of clubs, which leads the first trick */
const REMOVED: Record<number, string[]> = {
  3: [cardId("diamonds", 2)],
  4: [],
  5: [cardId("diamonds", 2), cardId("spades", 2)],
  6: [cardId("diamonds", 2), cardId("spades", 2), cardId("diamonds", 3), cardId("spades", 3)],
}

export const FULL_DECK: readonly Card[] = SUITS.flatMap((suit) => RANKS.map((rank) => ({ id: cardId(suit, rank), suit, rank })))

export const deckFor = (players: number): Card[] => FULL_DECK.filter((card) => !(REMOVED[players] ?? []).includes(card.id))

export const seatsOf = (state: State): string[] => state.players.map((player) => player.id)

export const isOver = (state: State): boolean => state.phase === "over"

/** The points a card carries: a heart is one, the queen of spades thirteen */
export const pointsOf = (card: Card): number => (card.suit === "hearts" ? 1 : card.id === QUEEN_OF_SPADES ? 13 : 0)

export const isPointCard = (card: Card): boolean => pointsOf(card) > 0

/** Where the cards go this round: left, right, across, hold at four players; left, right, hold at the other numbers */
export function directionOf(round: number, players: number): PassDirection {
  const cycle: PassDirection[] = players === 4 ? ["left", "right", "across", "hold"] : ["left", "right", "hold"]
  return cycle[(round - 1) % cycle.length]!
}

/** How many seats on the cards go: left is the next player in the order of play */
export function stepsOf(direction: PassDirection, players: number): number {
  if (direction === "left") return 1
  if (direction === "right") return -1
  if (direction === "across") return Math.floor(players / 2)
  return 0
}

export function waitingFor(state: State): string[] {
  if (state.phase === "passing") return pendingSubmissions(state.passes, seatsOf(state))
  if (state.phase === "playing") return [state.players[state.activePlayer]!.id]
  return []
}

export const totalsOf = (state: State): number[] => state.players.map((player) => player.pointsPerRound.reduce((a, b) => a + b, 0))

/** How far the game has come: the highest total over the target */
export function progress(state: State): number {
  if (isOver(state)) return 100
  return Math.min(99, (Math.max(0, ...totalsOf(state)) / state.options.target) * 100)
}

const stepKey = (state: State) => `${state.phase}:${state.round}:${state.phase === "playing" ? state.activePlayer : ""}:${state.trick.length}`

/** Runs `play`, then sets the clock of the step the game is on (the option `turnSeconds`) */
export function clocked(ctx: Ctx, at: number | undefined, play: () => void): void {
  const { s } = ctx
  const before = stepKey(s)
  play()
  const seconds = s.options.turnSeconds
  if (seconds <= 0 || isOver(s) || s.phase === "between") s.timer = null
  else if (before !== stepKey(s)) s.timer = at === undefined ? null : startTimer(at, seconds)
}

/** A hand in the order a player reads it: by suit (clubs, diamonds, spades, hearts), then by rank */
export function sortHand(hand: Card[]): Card[] {
  return [...hand].sort((a, b) => SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit) || a.rank - b.rank)
}
