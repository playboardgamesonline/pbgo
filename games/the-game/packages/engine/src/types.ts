import type { OptionValues, Results, RngPosition, SharedScore, Step } from "@pbgo/engine-kit"

/** The cards of the draw pile are numbered 2 to 99. In the state a card is its number over a thousand, so that a card is never mistaken for a count or a seat */
export const FIRST = 2
export const LAST = 99
export const TOTAL = LAST - FIRST + 1
const CARD = 1000
export const cardNumbered = (value: number): number => CARD + value
export const valueOf = (card: number): number => card - CARD

/** The four rows of the table: two that go up from 1, two that go down from 100 */
export const PILES = ["up", "up", "down", "down"] as const
export type Way = (typeof PILES)[number]
/** The number the start card of a pile shows */
export const START: Record<Way, number> = { up: 1, down: 100 }

/** What a player may tell the others about a pile without a number: leave it alone, or no big step on it */
export const SIGNALS = ["leave", "small"] as const
export type Signal = (typeof SIGNALS)[number]

export type PlayerState = {
  id: string
  hand: number[]
  /** What the player asks of each pile, null for nothing */
  signals: (Signal | null)[]
}

/** `start`: the players agree on who plays first; `playing`: turn after turn */
export type Phase = "start" | "playing" | "over"

export type State = {
  options: OptionValues
  /** Saved position of the stream of the shuffle. Secret */
  rng: RngPosition
  players: PlayerState[]
  phase: Phase
  /** The seat whose turn it is */
  turn: number
  /** The cards laid in the turn going on */
  laid: number
  /** The draw pile, its top first. Secret */
  deck: number[]
  /** The cards laid on each pile, the last one on top, without the start card */
  piles: number[][]
}

export type GameEvent =
  | { type: "began"; playerId: string }
  | { type: "played"; playerId: string; card: number; pile: number; /** The backwards trick: exactly ten the other way */ jump: boolean }
  | { type: "drew"; playerId: string; count: number }
  | { type: "deckEmpty"; playerId: string }
  | { type: "signalled"; playerId: string; pile: number; signal: Signal | null }
  | { type: "stuck"; playerId: string }
  | { type: "ended"; left: number }

export type GameStep = Step<State, GameEvent>

/** The actions a player sends: anything else is refused before the rules see it */
export const CLIENT_ACTIONS = ["start", "play", "endTurn", "signal"] as const

export type Action = (
  | { type: "start"; playerId: string }
  | { type: "play"; playerId: string; card: number; pile: number }
  | { type: "endTurn"; playerId: string }
  | { type: "signal"; playerId: string; pile: number; signal: Signal | null }
) & { at?: number }

export type PlayerView = {
  phase: Phase
  options: OptionValues
  me: { id: string; hand: number[]; /** The turn may be ended now */ canEnd: boolean } | null
  players: { id: string; cardCount: number; signals: (Signal | null)[] }[]
  activePlayerId: string | null
  /** The cards laid in the turn going on, and how many it takes at the least */
  laid: number
  needed: number
  /** The cards left in the draw pile */
  deck: number
  /** The top card of each pile (null: its start card), the one it covers, which everybody saw a moment ago, and how many lie there */
  piles: { top: number | null; under: number | null; count: number }[]
  /** The cards laid, over the 98 of the game */
  placed: number
  sharedScores: SharedScore[]
  results: Results | null
}
