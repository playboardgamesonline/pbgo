import type { Results, RngPosition, Standing, Step, Timer } from "@pbgo/engine-kit"

/** The boxes of the score sheet, from the top: the six of the upper part, then the seven of the lower part. Append only, never rename: the ids are the keys of the sheet in Sanity and of the scores of the state */
export const CATEGORIES = ["ones", "twos", "threes", "fours", "fives", "sixes", "threeKind", "fourKind", "fullHouse", "smallStraight", "largeStraight", "yams", "chance"] as const
export type Category = (typeof CATEGORIES)[number]

/** The number of dice, of rolls in a turn and of rounds (one box filled each) */
export const DICE = 5
export const ROLLS = 3
export const ROUNDS = CATEGORIES.length

export type PlayerState = {
  id: string
  /** What each box of the sheet holds, in the order of `CATEGORIES`: null while it is free */
  scores: (number | null)[]
  /** The bonus points of the Yam's rolled once the Yam's box held 50 (the option `extraYams`) */
  extra: number
}

/** What happened, as plain data: the board turns it into sentences. The state holds none. */
export type GameEvent =
  | { type: "rolled"; playerId: string; dice: number[]; kept: number[]; roll: number }
  | { type: "scored"; playerId: string; category: Category; points: number; bonus: number }
  | { type: "upperBonus"; playerId: string; points: number }
  | { type: "newRound"; round: number }

export type YamsStep = Step<State, GameEvent>

export type YamsOptions = {
  /** A Yam's rolled once the Yam's box holds 50 adds 100 points */
  extraYams: boolean
  turnSeconds: number
}

export type State = {
  rng: RngPosition
  options: YamsOptions
  players: PlayerState[]
  phase: "playing" | "over"
  round: number
  activePlayer: number
  /** The five dice of the turn going on, their faces; empty before its first roll */
  dice: number[]
  /** How many rolls the active player has made this turn, 0 to 3 */
  rolls: number
  /** Every roll of the game, counted: it names the throw of the dice, the same on every screen */
  thrown: number
  timer: Timer | null
}

export const CLIENT_ACTIONS = ["roll", "score"] as const
export const TIMEOUT = "timeout"

type Stamped = { at?: number }

export type Action = (
  | { type: "roll"; playerId: string; keep?: number[] }
  | { type: "score"; playerId: string; category: string }
  | { type: typeof TIMEOUT; playerId: string }
) &
  Stamped

export type PlayerView = {
  phase: State["phase"]
  options: YamsOptions
  round: number
  meId: string | null
  activePlayerId: string | null
  dice: number[]
  rolls: number
  thrown: number
  /** What each free box would score for the dice on the table, for the player whose turn it is (the dice are public): null for a box already filled, and every box null before the first roll */
  potential: (number | null)[]
  players: { id: string; scores: (number | null)[]; upper: number; bonus: number; extra: number; total: number }[]
  timer: { seconds: number } | null
  standings: Standing[]
  results: Results | null
}
