import type { NextRoundAction, Results, RngPosition, Standing, Step, Timer } from "@pbgo/engine-kit"

export const SUITS = ["clubs", "diamonds", "spades", "hearts"] as const
export type Suit = (typeof SUITS)[number]
/** 2 to 10, then the jack (11), the queen (12), the king (13) and the ace (14) */
export const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const
export const ACE = 14
/** Two 52-card decks and four jokers */
export const COPIES = 2
export const JOKERS = 4
export const HAND = 13
/** What the first melds of a player must be worth together */
export const OPENING = 51

/**
 * A card of the two decks. The id is unique (`hearts-5-b` is the second five of hearts, `joker-3` the third joker), the face is the picture it wears: the same faces as the 52-card games of the platform, and two
 * jokers, `joker-black` and `joker-red`
 */
export type Card = { id: string; face: string; suit: Suit | null; rank: number | null }

/** A card in a meld, with the card it stands for: a joker takes the suit and the rank it replaces (no suit in a set, where it is any of the suits that are missing) */
export type Placed = { card: Card; suit: Suit | null; rank: number }

/** A meld on the table: a set (3 or 4 cards of a rank, every suit once) or a run (3 cards or more of a suit in a row, the ace below the 2 or above the king), in the order it is read */
export type Meld = { kind: "set" | "run"; cards: Placed[]; ownerId: string }

export type PlayerState = {
  id: string
  hand: Card[]
  /** Whether the player made their opening this round: melds worth 51 points together, laid at once */
  opened: boolean
  /** The points left in their hand at the end of each round (0 for the player who went out) */
  penalties: number[]
}

export type GameEvent =
  | { type: "newRound"; round: number; dealerId: string }
  | { type: "drew"; playerId: string; from: "stock" | "discard"; card: Card | null }
  | { type: "melded"; playerId: string; melds: number[]; opening: number | null }
  | { type: "laidOff"; playerId: string; meld: number; card: Card; joker: Card | null }
  | { type: "discarded"; playerId: string; card: Card }
  | { type: "reshuffled"; count: number }
  /** The stock ran out a second time in the round: the round ends with nobody out */
  | { type: "stockOut" }
  | { type: "wentOut"; playerId: string }
  | { type: "roundScored"; penalties: number[] }

export type RamiStep = Step<State, GameEvent>

export type RamiOptions = {
  /** The game ends after the round that takes a player to this total or past it; the lowest total wins */
  target: number
  turnSeconds: number
}

export type State = {
  rng: RngPosition
  options: RamiOptions
  players: PlayerState[]
  round: number
  dealer: number
  phase: "playing" | "between" | "over"
  /** `draw`: the active player takes the top card of the stock or of the discard pile; `play`: they may meld and lay off, then discard */
  turnStep: "draw" | "play"
  activePlayer: number
  stock: Card[]
  /** The discard pile, its top card last */
  discard: Card[]
  melds: Meld[]
  /** How many times the discard pile was turned into a new stock this round: once only, the next time the stock runs out the round ends */
  restocks: number
  /** The card the active player took from the discard pile this turn: they may not discard it again */
  taken: string | null
  timer: Timer | null
  /** The clock of the break between two rounds, set by the flow of the kit */
  break?: Timer
}

/** How long the board takes to show what a round gave before the break is counted, in seconds: the last cards are read, then gathered */
export const COUNT_SECONDS = 3

export const CLIENT_ACTIONS = ["draw", "meld", "layOff", "discard"] as const
export const TIMEOUT = "timeout"

type Stamped = { at?: number }

/** `nextRound` is the clock of the break's (the flow of the kit plays it); `timeout` is the clock's too. Neither is a client's */
export type Action =
  | NextRoundAction
  | ((
  | { type: "draw"; playerId: string; from: "stock" | "discard" }
  /** One meld or more, each its card ids: the first melds of a round together, worth 51 points */
  | { type: "meld"; playerId: string; groups: string[][] }
  /** A card added to a meld of the table; with `joker`, it takes the place of the joker that stands for it, which goes to the player's hand */
  | { type: "layOff"; playerId: string; cardId: string; meld: number; joker?: boolean }
  | { type: "discard"; playerId: string; cardId: string }
  | { type: typeof TIMEOUT; playerId: string }
    ) &
      Stamped)

export type PlayerView = {
  phase: State["phase"]
  options: RamiOptions
  round: number
  dealerId: string
  turnStep: State["turnStep"]
  me: { id: string; hand: Card[]; opened: boolean } | null
  players: { id: string; cardCount: number; opened: boolean; total: number; penalties: number[] }[]
  activePlayerId: string | null
  stockCount: number
  /** The top card of the discard pile, and how many lie in it */
  discardTop: Card | null
  discardCount: number
  melds: Meld[]
  taken: string | null
  timer: { seconds: number } | null
  standings: Standing[]
  results: Results | null
}
