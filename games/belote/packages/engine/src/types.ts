import type { NextRoundAction, Results, RngPosition, SharedScore, Standing, Step, Timer } from "@pbgo/engine-kit"

export const SUITS = ["clubs", "diamonds", "spades", "hearts"] as const
export type Suit = (typeof SUITS)[number]
/** The 32-card deck: 7 to 10, then the jack (11), the queen (12), the king (13) and the ace (14) */
export const RANKS = [7, 8, 9, 10, 11, 12, 13, 14] as const

/** A card of the 32-card deck. Its id says the card (`hearts-11` is the jack of hearts), the same ids as the 52-card games of the platform */
export type Card = { id: string; suit: Suit; rank: number }

export type PlayedCard = { playerId: string; card: Card }

/** What a player said in the bidding of a round: they passed, or took with a suit as trump */
export type Said = "pass" | Suit

export type PlayerState = { id: string; hand: Card[] }

/** The two teams, partners sitting across from each other: seats 0 and 2, seats 1 and 3 */
export type Team = 0 | 1

export type TeamState = {
  /** The cards of the tricks the team won this round */
  taken: Card[]
  tricks: number
  /** The points of each finished round */
  pointsPerRound: number[]
}

/** What happened, as plain data: the board turns it into sentences. The state holds none. */
export type GameEvent =
  | { type: "newRound"; round: number; dealerId: string; turned: Card }
  | { type: "bid"; playerId: string; said: Said; turn: 1 | 2 }
  | { type: "redeal"; dealerId: string }
  | { type: "contract"; playerId: string; trump: Suit }
  | { type: "cardPlayed"; playerId: string; card: Card }
  | { type: "belote"; playerId: string; word: "belote" | "rebelote" }
  | { type: "trickWon"; playerId: string; points: number }
  | { type: "roundScored"; points: [number, number]; made: boolean; capot: boolean }

export type BeloteStep = Step<State, GameEvent>

export type BeloteOptions = {
  /** The game ends after the round that takes a team to this total or past it; the higher total wins */
  target: number
  turnSeconds: number
}

export type State = {
  rng: RngPosition
  options: BeloteOptions
  players: PlayerState[]
  teams: [TeamState, TeamState]
  round: number
  dealer: number
  /** `bidding`: each player in turn takes the turned card's suit or passes, then names another suit or passes; `playing`: eight tricks */
  phase: "bidding" | "playing" | "between" | "over"
  /** The card turned up after the first five cards: its suit is offered as trump in the first turn of the bidding, and the taker gets it */
  turned: Card | null
  /** The cards left after the first deal, face down: the taker gets two and the others three each */
  stock: Card[]
  bidTurn: 1 | 2
  /** What each player said in the bidding of this round, by seat */
  said: (Said | null)[]
  activePlayer: number
  trump: Suit | null
  taker: number | null
  trick: PlayedCard[]
  lastTrick: { cards: PlayedCard[]; winnerId: string } | null
  tricksPlayed: number
  /** The player who holds the king and the queen of trumps, and how many of the two they have played (belote, then rebelote): their team scores 20 */
  belote: { seat: number; played: number } | null
  timer: Timer | null
  /** The clock of the break between two rounds, set by the flow of the kit */
  break?: Timer
}

/** How long the board takes to show what a round gave before the break is counted, in seconds: the last cards are read, then gathered */
export const COUNT_SECONDS = 3

export const CLIENT_ACTIONS = ["bid", "playCard"] as const
export const TIMEOUT = "timeout"

type Stamped = { at?: number }

/** `nextRound` is the clock of the break's (the flow of the kit plays it); `timeout` is the clock's too. Neither is a client's */
export type Action =
  | NextRoundAction
  | ((
  | { type: "bid"; playerId: string; take: boolean; suit?: Suit }
  | { type: "playCard"; playerId: string; cardId: string }
  | { type: typeof TIMEOUT; playerId: string }
    ) &
      Stamped)

export type PlayerView = {
  phase: State["phase"]
  options: BeloteOptions
  round: number
  dealerId: string
  /** The card turned up, while the players bid */
  turned: Card | null
  bidTurn: 1 | 2
  trump: Suit | null
  takerId: string | null
  /** The viewer's hand and the ids of the cards they may play now (none off their turn) */
  me: { id: string; hand: Card[]; playable: string[]; team: Team } | null
  players: { id: string; team: Team; cardCount: number; said: Said | null; belote: number }[]
  activePlayerId: string | null
  trick: PlayedCard[]
  lastTrick: State["lastTrick"]
  tricksPlayed: number
  /** Each team: its players in seat order, its total, its rounds, and the card points and tricks it took this round (public: the tricks lie in front of the team) */
  teams: { players: string[]; points: number; pointsPerRound: number[]; roundPoints: number; tricks: number }[]
  timer: { seconds: number } | null
  standings: Standing[]
  sharedScores: SharedScore[]
  results: Results | null
}
