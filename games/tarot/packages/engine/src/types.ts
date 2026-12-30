import type { NextRoundAction, Results, RngPosition, Standing, Step, Timer } from "@pbgo/engine-kit"

export const SUITS = ["clubs", "diamonds", "spades", "hearts"] as const
export type Suit = (typeof SUITS)[number]
/** The ranks of a suit: 1 to 10, then the jack (11), the knight (12), the queen (13) and the king (14) */
export const RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const
export const KING = 14
/** The trumps, 1 (the petit) to 21 */
export const TRUMPS = 21

/** A card of the 78: a suit card, a trump (`suit` "trump", rank 1 to 21) or the excuse (`suit` "excuse", rank 0). Its id says it: `hearts-14`, `trump-21`, `excuse` */
export type Card = { id: string; suit: Suit | "trump" | "excuse"; rank: number }

export type PlayedCard = { playerId: string; card: Card }

/** The contracts, from the lowest: the petite, the garde, the garde sans (the chien goes to the taker's tricks unseen) and the garde contre (it goes to the defence) */
export const CONTRACTS = ["petite", "garde", "gardeSans", "gardeContre"] as const
export type Contract = (typeof CONTRACTS)[number]
export const MULTIPLIER: Record<Contract, number> = { petite: 1, garde: 2, gardeSans: 4, gardeContre: 6 }

export type Said = "pass" | Contract

export type PlayerState = {
  id: string
  hand: Card[]
  /** The cards of the tricks the player won this round */
  taken: Card[]
  /** The points of each finished round */
  scores: number[]
}

export type GameEvent =
  | { type: "newRound"; round: number; dealerId: string }
  | { type: "bid"; playerId: string; said: Said }
  | { type: "redeal"; dealerId: string }
  | { type: "called"; playerId: string; king: string }
  | { type: "chienShown"; cards: Card[] }
  | { type: "discarded"; playerId: string; count: number }
  | { type: "cardPlayed"; playerId: string; card: Card }
  | { type: "partnerKnown"; playerId: string }
  | { type: "trickWon"; playerId: string }
  | { type: "handfulShown"; playerId: string; level: HandfulLevel; cards: Card[] }
  | { type: "slamSaid"; playerId: string; announced: boolean }
  | { type: "roundScored"; takerId: string; partnerId: string | null; contract: Contract; points: number; needed: number; bouts: number; petitAuBout: number; handful: number; slam: number; made: boolean; scores: number[] }

/** The three poignées: a simple, a double and a triple, by how many trumps are shown */
export const HANDFUL_LEVELS = ["simple", "double", "triple"] as const
export type HandfulLevel = (typeof HANDFUL_LEVELS)[number]
/** How many trumps each poignée shows, by the number of players (FFT) */
export const HANDFUL_SIZES: Record<number, [number, number, number]> = { 3: [13, 15, 18], 4: [10, 13, 15], 5: [8, 10, 13] }
/** What each poignée is worth, never multiplied by the contract */
export const HANDFUL_BONUS: Record<HandfulLevel, number> = { simple: 20, double: 30, triple: 40 }
/** What a chelem is worth: announced and made, announced and missed, made without being announced */
export const SLAM_BONUS = { announced: 400, missed: -200, unannounced: 200 } as const

export type TarotStep = Step<State, GameEvent>

export type TarotOptions = {
  /** How many rounds the game lasts (the rounds that nobody takes are dealt again and do not count) */
  rounds: number
  turnSeconds: number
  /** Whether a player may show a poignée before their first card */
  handful: boolean
  /** Whether the taker is asked to announce a chelem before the first trick */
  slam: boolean
}

export type State = {
  rng: RngPosition
  options: TarotOptions
  players: PlayerState[]
  round: number
  dealer: number
  /** `bidding`: each player once, pass or a higher contract; `calling` (5 players): the taker names a king; `discarding`: the taker takes the chien and puts as many cards aside; `slam`: the taker says whether they announce a chelem (when the option is on); `playing`: the tricks */
  phase: "bidding" | "calling" | "discarding" | "slam" | "playing" | "between" | "over"
  chien: Card[]
  /** What each player said this round, by seat */
  said: (Said | null)[]
  contract: Contract | null
  taker: number | null
  /** The card the taker called at 5 players, and the seat that holds it (secret until it is played) */
  called: string | null
  partner: number | null
  partnerKnown: boolean
  /** The cards the taker put aside (the écart), or the chien of a garde sans or contre: counted at the end for the taker's side, or the defence's */
  aside: Card[]
  activePlayer: number
  trick: PlayedCard[]
  lastTrick: { cards: PlayedCard[]; winnerId: string } | null
  tricksPlayed: number
  /** Who played the excuse this round and who won its trick: it stays with its player's side, who gives a half point for it */
  excuse: { owner: number; winner: number } | null
  /** Who won the last trick, and whether the petit was in it */
  petitAuBout: number | null
  /** The poignées shown this round: by whom, which, and the trumps (and the excuse) seen by all */
  handfuls?: { seat: number; level: HandfulLevel; cards: Card[] }[]
  /** The seat that announced a chelem this round, or null */
  slam?: number | null
  /** The seat that won each trick of the round, in order */
  winners?: number[]
  timer: Timer | null
  /** The clock of the break between two rounds, set by the flow of the kit */
  break?: Timer
}

/** How long the board takes to show what a round gave before the break is counted, in seconds: the last cards are read, then gathered */
export const COUNT_SECONDS = 3

export const CLIENT_ACTIONS = ["bid", "call", "discard", "slam", "handful", "playCard"] as const
export const TIMEOUT = "timeout"

type Stamped = { at?: number }

/** `nextRound` is the clock of the break's (the flow of the kit plays it); `timeout` is the clock's too. Neither is a client's */
export type Action =
  | NextRoundAction
  | ((
  | { type: "bid"; playerId: string; said: Said }
  | { type: "call"; playerId: string; cardId: string }
  | { type: "discard"; playerId: string; cardIds: string[] }
  | { type: "slam"; playerId: string; announce: boolean }
  | { type: "handful"; playerId: string; cardIds: string[] }
  | { type: "playCard"; playerId: string; cardId: string }
  | { type: typeof TIMEOUT; playerId: string }
    ) &
      Stamped)

export type PlayerView = {
  phase: State["phase"]
  options: TarotOptions
  round: number
  dealerId: string
  /** The contracts the viewer may still say on their bid */
  contracts: Contract[]
  contract: Contract | null
  takerId: string | null
  called: string | null
  /** The partner of the taker, once the called king was played; to the partner, from the start */
  partnerId: string | null
  /** The chien: face down while the players bid, face up to all while the taker of a petite or a garde takes it */
  chien: { count: number; cards: Card[] | null }
  /** How many cards the taker puts aside */
  asideCount: number
  /** The viewer's hand, and on their turn what they may do with it: the cards they may play, put aside, or call (the ids of the kings, at 5) */
  me: { id: string; hand: Card[]; playable: string[]; discardable: string[]; callable: string[]; handfuls: HandfulLevel[] } | null
  /** The poignées shown this round, seen by all */
  handfuls: { playerId: string; level: HandfulLevel; cards: Card[] }[]
  /** Who announced a chelem this round */
  slamBy: string | null
  players: { id: string; cardCount: number; said: Said | null; total: number; scores: number[]; tricks: number }[]
  activePlayerId: string | null
  trick: PlayedCard[]
  lastTrick: State["lastTrick"]
  tricksPlayed: number
  timer: { seconds: number } | null
  standings: Standing[]
  results: Results | null
}
