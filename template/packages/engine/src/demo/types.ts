import type { NextRoundAction, Results, RngPosition, Standing, Step, Submissions, Timer } from "@pbgo/engine-kit"

export const CARD_COLORS = ["sun", "moon", "star", "comet"] as const
export type CardColor = (typeof CARD_COLORS)[number]
export const MAX_VALUE = 10

export type Card = { id: string; color: CardColor; value: number }

export type PlayedCard = { playerId: string; card: Card }

export type PlayerState = {
  id: string
  hand: Card[]
  pointsPerRound: number[]
}

/**
 * What happened, as plain data: the board turns it into sentences (the history of the HUD). A move says it with `step`, the platform keeps it in the log of the table and sends each player their lines of it (`useGameLog`):
 * the state holds none.
 */
export type GameEvent =
  | { type: "cardPlayed"; playerId: string; card: Card }
  | { type: "trickWon"; playerId: string; cards: Card[] }
  | { type: "newRound"; round: number }

/** What a move gives back: the new state and the events it says. */
export type DemoStep = Step<State, GameEvent>

export type DemoOptions = { handSize: number; inverse: boolean; bids: boolean; turnSeconds: number }

export type State = {
  /** Saved position of the stream of the game: the first leader, then the shuffle of every round. As secret as the hands */
  rng: RngPosition
  options: DemoOptions
  /** The rounds of this game, from the speed of the table (`goalFor`). Absent for a table set up with none: the rulebook's */
  goal?: number
  players: PlayerState[]
  round: number
  roundLeader: number
  activePlayer: number
  trick: PlayedCard[]
  lastTrick: { cards: PlayedCard[]; winnerId: string } | null
  /** `bidding`: the simultaneous step at the start of a round (option `bids`), then `playing`, one player at a time; `between` two rounds, while the table reads what the round gave */
  phase: "bidding" | "playing" | "between" | "over"
  /** Number of tricks each player announced for the round, `null` until they did. Secret while the phase is `bidding`; empty without the `bids` option */
  bids: Submissions<number>
  /** The clock of the step the game is on, for the option `turnSeconds`: when it ends and how long it was set for. `null` without the option, between two moves that nobody told the time of, and once the game is over */
  timer: Timer | null
  /** The clock of the break between two rounds, set by the flow of the kit */
  break?: Timer
}

/** How long the board takes to show what a round gave before the break is counted, in seconds: the last trick is read, then gathered */
export const COUNT_SECONDS = 2

/** The actions a player sends: anything else is refused before the rules see it */
export const CLIENT_ACTIONS = ["bid", "playCard"] as const

/** The type of the system action that ends a step whose clock ran out: no entry of `CLIENT_ACTIONS` */
export const TIMEOUT = "timeout"

/** What the server puts on every action it plays: the time it played it at (`PlayerAction.at`) */
type Stamped = { at?: number }

/**
 * `nextRound` is the clock of the break's (the flow of the kit plays it). `timeout` is the clock's too, a system action: the turn or the step that runs out is played for the players it was waiting for. It is not in `CLIENT_ACTIONS`, and only `SYSTEM_PLAYER` may carry it.
 */
export type Action =
  | NextRoundAction
  | (({ type: "playCard"; playerId: string; cardId: string } | { type: "bid"; playerId: string; amount: number } | { type: typeof TIMEOUT; playerId: string }) & Stamped)

export type PlayerView = {
  phase: State["phase"]
  options: DemoOptions
  round: number
  /** The rounds of the game */
  rounds: number
  me: { id: string; hand: Card[]; bid: number | null } | null
  players: {
    id: string
    cardCount: number
    points: number
    pointsPerRound: number[]
    /** Public: the player has announced their bid (their own bid is only known to them until everybody has) */
    hasBid: boolean
    /** Revealed once everybody has bid, `null` before */
    bid: number | null
  }[]
  activePlayerId: string | null
  trick: PlayedCard[]
  lastTrick: State["lastTrick"]
  /** How long each step lasts, for a game with the option `turnSeconds`: the board draws the time left from it and from the deadline the platform gives it. `null` without the option and between two steps that nobody told the time of */
  timer: { seconds: number } | null
  /** What each player has so far, for the list of the players of the HUD */
  standings: Standing[]
  results: Results | null
}
