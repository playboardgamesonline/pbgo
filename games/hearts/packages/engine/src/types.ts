import type { NextRoundAction, Results, RngPosition, Standing, Step, Submissions, Timer } from "@pbgo/engine-kit"

export const SUITS = ["clubs", "diamonds", "spades", "hearts"] as const
export type Suit = (typeof SUITS)[number]
/** Ranks from 2 to 14: the jack is 11, the queen 12, the king 13 and the ace 14 */
export const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const

/** A card of the 52-card deck. Its id says the card (`spades-12` is the queen of spades): a hand is private, and the view never sends another player's */
export type Card = { id: string; suit: Suit; rank: number }

export type PlayedCard = { playerId: string; card: Card }

/** Where the hands go before a round's first trick: to the next player (`left`), to the one before (`right`), across the table (`across`, at four) or nowhere (`hold`) */
export type PassDirection = "left" | "right" | "across" | "hold"

export type PlayerState = {
  id: string
  hand: Card[]
  /** The cards of the tricks the player won this round, the points they carry counted at its end */
  taken: Card[]
  /** The points of each finished round: penalties, the fewest win */
  pointsPerRound: number[]
}

/** What happened, as plain data: the board turns it into sentences. The state holds none. */
export type GameEvent =
  | { type: "newRound"; round: number; direction: PassDirection }
  | { type: "cardsPassed"; direction: PassDirection }
  | { type: "cardPlayed"; playerId: string; card: Card }
  | { type: "heartsBroken"; playerId: string }
  | { type: "trickWon"; playerId: string; cards: Card[]; points: number }
  | { type: "moonShot"; playerId: string }
  | { type: "roundScored"; points: number[] }

export type HeartsStep = Step<State, GameEvent>

export type HeartsOptions = {
  /** The game ends after the round that takes a player to this total or past it */
  target: number
  /** Taking every heart and the queen of spades gives the others 26 points, and the taker none */
  moon: boolean
  turnSeconds: number
}

export type State = {
  rng: RngPosition
  options: HeartsOptions
  players: PlayerState[]
  round: number
  /** `passing`: the simultaneous step where everybody gives three cards; `playing`: one trick after another; `between` two rounds, while the table reads what the round gave */
  phase: "passing" | "playing" | "between" | "over"
  /** The three cards each player gives this round, `null` until they chose. Secret while passing */
  passes: Submissions<string[]>
  activePlayer: number
  trick: PlayedCard[]
  lastTrick: { cards: PlayedCard[]; winnerId: string } | null
  /** Tricks finished this round: the first one takes no points unless a hand holds nothing else */
  tricksPlayed: number
  /** A heart has been played this round: hearts may now be led */
  heartsBroken: boolean
  timer: Timer | null
  /** The clock of the break between two rounds, set by the flow of the kit */
  break?: Timer
}

/** How long the board takes to show what a round gave before the break is counted, in seconds: the last trick is read, then gathered */
export const COUNT_SECONDS = 3

export const CLIENT_ACTIONS = ["passCards", "playCard"] as const
export const TIMEOUT = "timeout"

type Stamped = { at?: number }

/** `nextRound` is the clock of the break's (the flow of the kit plays it); `timeout` is the clock's too. Neither is a client's */
export type Action =
  | NextRoundAction
  | (({ type: "passCards"; playerId: string; cardIds: string[] } | { type: "playCard"; playerId: string; cardId: string } | { type: typeof TIMEOUT; playerId: string }) & Stamped)

export type PlayerView = {
  phase: State["phase"]
  options: HeartsOptions
  round: number
  direction: PassDirection
  /** The viewer's hand, the three cards they chose to give while passing, and the ids of the cards they may play now (none off their turn) */
  me: { id: string; hand: Card[]; passed: string[] | null; playable: string[] } | null
  players: {
    id: string
    cardCount: number
    /** Total of the finished rounds */
    points: number
    pointsPerRound: number[]
    /** Points of the tricks won so far this round (public: the taken tricks lie face up in front of the player) */
    roundPoints: number
    tricks: number
    hasPassed: boolean
  }[]
  activePlayerId: string | null
  trick: PlayedCard[]
  lastTrick: State["lastTrick"]
  heartsBroken: boolean
  tricksPlayed: number
  timer: { seconds: number } | null
  standings: Standing[]
  results: Results | null
}
