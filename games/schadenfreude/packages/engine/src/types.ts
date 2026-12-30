import type { NextRoundAction, OptionValues, Results, RngPosition, Standing, Step, Timer } from "@pbgo/engine-kit"
import type { Card, CardId, Suit } from "./catalogue"

/**
 * Schadenfreude: the types the engine and the board share.
 *
 * Hidden: the hands of the others, and the cards set aside at the deal. Public: the trick, the cards each player has collected this round, the points.
 */

/** A card played to the trick, and the seat that played it */
export type Play = { seat: number; card: CardId }

/** The state holds ids and numbers only, and every order comes from an array */
export type State = {
  options: OptionValues
  /** The total that a player may reach and not pass, from the speed of the table (`goalFor`). Absent for a table set up with none: the rulebook's */
  goal?: number
  /** Player ids in seat order, clockwise */
  seats: string[]
  /** Saved position of the stream of the game: the first leader, the shuffles, the leader drawn on a tie. As secret as the hands */
  rng: RngPosition
  /** The number of the round going on, or of the last one between two rounds */
  round: number
  /** By seat, in the order they were dealt. Hidden from the others */
  hands: CardId[][]
  /** By seat: the cards collected this round that still count, the values all different. Public */
  piles: CardId[][]
  /** The seat that leads the trick going on */
  leader: number
  /** The trick going on, in the order it was played */
  trick: Play[]
  /** The last trick taken this round, whole; empty before the first. Who took it and what they kept follow from it */
  lastTrick: Play[]
  /** The cards of the last trick's winner that a card of the same value took away with it (from both the trick and their pile) */
  cancelled: CardId[]
  /** The points of each finished round, by seat, before the floor of the track: `scores[round][seat]` */
  scores: number[][]
  /** The clock of the break between two rounds */
  break?: Timer
}

/** On your turn, play the card `card` of your hand. Nobody deals: the clock of the break does */
export type Action = { type: "play"; playerId: string; card: CardId; at?: number } | NextRoundAction

export const CLIENT_ACTIONS = ["play"] as const satisfies readonly Action["type"][]

/** How long the board takes to show what a round gave before the break is counted, in seconds: the last trick is read, then gathered */
export const COUNT_SECONDS = 4

/**
 * What happened, as plain data. Everything here is public.
 * `kept` is what the winner of a trick takes (their card and every card that did not follow), `cancelled` what left with a card of the same value, from the trick or from their pile, `discarded` the other cards that followed.
 */
export type GameEvent =
  | { type: "deal"; round: number; leader: string }
  | { type: "play"; playerId: string; card: CardId }
  | { type: "trick"; playerId: string; kept: CardId[]; cancelled: CardId[]; discarded: CardId[] }
  | { type: "scored"; points: number[]; totals: number[] }
  | { type: "over"; winners: string[] }

export type GameStep = Step<State, GameEvent>

/**
 * What the engine refuses with an `EngineError`, by code. The platform words the shared ones; the game's own are listed in `ERROR_CODES` of the binding.
 */
export const SCHADENFREUDE_ERROR_CODES = [
  "INVALID_PLAYERS", // the table is not 3 to 5 different players
  "GAME_OVER", // the game is over
  "INVALID_ACTION", // not an action of the game
  "INVALID_PHASE", // a round that is started while one goes on
  "NOT_YOUR_TURN", // somebody else plays now
  "NOT_WAITING", // an absent player the game does not wait for
  "UNKNOWN_CARD", // the card is not in the hand
  "MUST_FOLLOW", // the hand holds the lead suit, and the card is neither of it nor a Jester
] as const

export type PublicPlay = { playerId: string; card: Card }

export type PublicTrick = { plays: PublicPlay[]; winner: string; kept: CardId[]; cancelled: CardId[] }

export type PublicPhase = { kind: "play"; player: string; led: Suit | null } | { kind: "between"; next: string | null } | { kind: "over" }

export type PublicSeat = {
  id: string
  /** How many cards they hold */
  cards: number
  /** The cards they collected this round, the lowest value first */
  pile: Card[]
  /** What their pile is worth now, counted in `total` only at the end of the round */
  pending: number
  /** Where they stand on the track */
  total: number
}

export type PlayerView = {
  round: number
  target: number
  phase: PublicPhase
  me: { id: string; hand: Card[]; playable: CardId[] } | null
  players: PublicSeat[]
  trick: PublicPlay[]
  lastTrick: PublicTrick | null
  /** The points of each finished round, by seat, and where each player stood after it */
  sheet: { points: number[]; totals: number[] }[]
  standings: Standing[]
  results: Results | null
}
