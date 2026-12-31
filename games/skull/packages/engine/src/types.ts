import type { Results, RngPosition, Standing, Step, Timer } from "@pbgo/engine-kit"

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 6
/** Three flowers and a skull each */
export const DISCS_EACH = 4
/** Two challenges won win the game */
export const GOAL = 2
/** What the board takes to show how a challenge ended, before the time to read it: it is won, a disc is taken by the player whose skull it was, or the challenger chose the one they lose (or only who starts) */
export const COUNT_SECONDS = { won: 4, taken: 3.8, chosen: 2 }
/** The time to read it then: short, since nothing is counted between two challenges */
export const READ_SECONDS = 2

export type DiscType = "flower" | "skull"
export type Disc = { id: number; type: DiscType }

export type PlayerState = {
  id: string
  /** The discs in hand, by id */
  hand: number[]
  /** The discs on the mat, the bottom one first */
  stack: number[]
  /** How many discs of the stack are turned over, counted from its top */
  up: number
  /** Challenges won: at the first one the mat is turned to its flower side */
  wins: number
  passed: boolean
}

export type Stage =
  /** Everybody lays their first disc, in secret and in any order */
  | { kind: "place" }
  /** A player lays one more disc or opens the bidding */
  | { kind: "turn"; seat: number }
  /** A player bids more than `bidder` or passes */
  | { kind: "bid"; seat: number; bid: number; bidder: number }
  /** The challenger turns discs over until `bid` of them are flowers */
  | { kind: "challenge"; seat: number; bid: number }
  /** The challenger turned their own skull over: they choose the disc they lose */
  | { kind: "discard"; seat: number }
  /** The challenger is out by their own skull: they choose who starts */
  | { kind: "starter"; seat: number }
  /** The table reads how the challenge ended. `lost` leaves the game when the discs are taken back */
  | { kind: "between"; challenger: number; won: boolean; lost: number | null; next: number; break?: Timer }
  | { kind: "over"; winner: number }

export type State = {
  /** The challenges to win, from the speed of the table (`goalFor`). Absent for a table set up with none: the rulebook's */
  goal?: number
  /** The stream of the game: who starts, the discs taken at random, the ids. Secret */
  rng: RngPosition
  /** `ids[disc]` is the id held by a disc of the catalogue: four a seat, the skull first. Issued again every round. Secret */
  ids: number[]
  players: PlayerState[]
  round: number
  /** Who plays first in this round */
  first: number
  stage: Stage
}

export type GameEvent =
  | { type: "round"; round: number; first: string }
  | { type: "placed"; playerId: string }
  | { type: "bid"; playerId: string; amount: number }
  | { type: "passed"; playerId: string }
  | { type: "challenge"; playerId: string; amount: number }
  | { type: "flipped"; playerId: string; owner: string; disc: Disc }
  | { type: "won"; playerId: string; wins: number }
  | { type: "failed"; playerId: string; owner: string }
  /** `disc` is told to the player who loses it alone; `by` took it without looking, null when its player chose it or had no other */
  | { type: "lost"; playerId: string; by: string | null; disc: DiscType | null }
  | { type: "out"; playerId: string }
  | { type: "starter"; playerId: string; starter: string }
  | { type: "over"; winner: string }

export type SkullStep = Step<State, GameEvent>

/** The actions a player sends: anything else is refused before the rules see it */
export const CLIENT_ACTIONS = ["place", "bid", "pass", "flip", "discard", "starter"] as const

export type Action = (
  | { type: "place"; playerId: string; disc: number }
  | { type: "bid"; playerId: string; amount: number }
  | { type: "pass"; playerId: string }
  | { type: "flip"; playerId: string; owner: string }
  | { type: "discard"; playerId: string; disc: number }
  | { type: "starter"; playerId: string; starter: string }
) & { at?: number }

/** What the viewer may do now, the only thing the board has to light up. Null when the game does not wait for them */
export type Moves = {
  place: boolean
  /** The lowest and the highest number they may name */
  bid: { min: number; max: number } | null
  pass: boolean
  /** The players whose top disc they may turn over */
  flip: string[]
  discard: boolean
  starter: string[]
}

export type PlayerView = {
  stage: Stage["kind"]
  round: number
  /** The challenges to win */
  goal: number
  first: string
  /** `lost` is the disc a challenger has just lost, which they alone know */
  me: { id: string; hand: Disc[]; stack: Disc[]; lost: Disc | null } | null
  players: {
    id: string
    /** The discs they still own */
    discs: number
    inHand: number
    /** The bottom disc first; `type` is null while a disc is face down */
    stack: { id: number; type: DiscType | null }[]
    wins: number
    passed: boolean
    out: boolean
  }[]
  /** Whose turn it is, null while everybody lays their first disc and between two rounds */
  activeId: string | null
  /** The highest number named so far and who named it: the challenge once the bidding is over */
  bid: { playerId: string; amount: number } | null
  /** Discs turned over by the challenger, of `bid.amount` */
  flipped: number
  onTable: number
  moves: Moves | null
  standings: Standing[]
  results: Results | null
}
