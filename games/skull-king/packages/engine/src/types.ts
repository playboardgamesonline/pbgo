import type { CardFace, LogEntry, OptionValues, Results, NextRoundAction, Standing, Step, Submissions, Timer, RngPosition } from "@pbgo/engine-kit"
import type { CardKey, Suit } from "./catalogue"
import type { Declaration } from "./scoring"

/**
 * Skull King: the types the engine and the board share.
 *
 * A card is a number in the state: the opaque id it holds right now (`ids` of the engine-kit). What it is (its face) comes from the catalogue of the game (`catalogue.ts`), which is constant and never
 * stored. Every card goes back into hiding when the cards are gathered for a deal, so each deal issues the 70 ids anew: an id seen in one round says nothing in the next.
 *
 * Hidden: the hands of the other players, the cards not dealt, Graybeard's ghost's pile, a bid until the last one is in, and the cards of a trick once the next one has begun (reading 6). Everything else is
 * public: the bids once shown, the trick going on, how many tricks each player has taken, the score sheet.
 */

/** A card a viewer sees: the id it holds now and its face (a key of `CARDS`, e.g. "parrot-7" or "skull-king"). */
export type Face = CardFace<CardKey>

/**
 * A card played to a trick: who played it (a seat, or `null` for Graybeard's ghost at two players), the card (its id) and, for the Tigress only, what she was declared as (p. 10). A play of any other card
 * has no `as`.
 */
export type Play = { seat: number | null; card: number; as?: Declaration }

/**
 * A round of the score sheet (p. 14), by seat: the bids, the tricks taken and the bonus scored (the bonus of the cards captured when the bid was made exactly, 0 otherwise). The bid points, the round points
 * and the totals are worked out from it, with the cards dealt that round.
 */
export type Row = { bids: number[]; tricks: number[]; bonus: number[] }

/**
 * The state holds ids and numbers only. Every order comes from an array (`seats`, the hands, the piles, the tricks), never from the keys of an object: the state is stored as `jsonb`, which does not keep
 * them; `bids` is a lookup by player id, read in seat order.
 *
 * Each id of `ids` is in exactly one place: a hand, the ghost's pile, the deck, the trick going on or a trick taken.
 */
export type State = {
  /** The options of the table, resolved (there are none). */
  options: OptionValues
  /** Player ids in seat order, clockwise: the player on the left of seat 3 is seat 4. */
  seats: string[]
  /** The rounds that end this game, from the speed of the table (`goalFor`). Absent for a table set up with none: the rulebook's. */
  goal?: number
  /** `ids[card]` is the id the card at index `card` of the catalogue holds this round. */
  ids: number[]
  /** Saved position of the stream of the shuffles (and of the first dealer). */
  rng: RngPosition
  /** Saved position of the stream of the card ids, a side stream: drawing from it never moves the shuffles. */
  idsRng: RngPosition
  /** The round going on (1 to 10, then 11 and on while a tie for the highest total is played off), or the last one between two rounds and once the game is over. */
  round: number
  /** The clock of the break between two rounds, from the action that ended a round to the deal of the next: nobody is waited for while it runs. Absent for a round that ended with no clock (its next dealer deals). */
  break?: Timer
  /** The seat that dealt that round: the seat on their left leads its first trick, and deals the next round (p. 11). */
  dealer: number
  /** By seat: the cards in hand. */
  hands: number[][]
  /** At two players, Graybeard's ghost's pile, face down, top first (p. 15). Empty at every other table. */
  ghost: number[]
  /** The cards not dealt this round, face down and unused. */
  deck: number[]
  /** The bids of the round, by player id: `null` until made. Secret until every one is in (p. 6). */
  bids: Submissions<number>
  /** The trick going on, in the order the cards were played; empty between two tricks. */
  trick: Play[]
  /** The tricks taken this round, in the order they were taken, each as it was played: who won each, and so who leads, how many tricks each player has and the cards that earn a bonus, are worked out from them. */
  taken: Play[][]
  /** The score sheet: one row for each round scored. */
  sheet: Row[]
}

/**
 * What a player can do.
 * - `bid`: while the bids are open, bid `amount` tricks, a whole number from 0 to the cards dealt to each hand this round. A player who has bid may bid again until the last bid is in (reading 9).
 * - `play`: on their turn, play the card `card` (its id) of their hand. `as` says what the Tigress is played as, a Pirate or an Escape; it is read for the Tigress only.
 * - `deal`: between two rounds, the next dealer deals the next round, for a round that ended with no clock.
 * - `nextRound`: the clock's, at the end of the break between two rounds (`NextRoundAction` of the kit); no player sends it.
 */
export type Action =
  | { type: "bid"; playerId: string; amount: number }
  | { type: "play"; playerId: string; card: number; as?: Declaration }
  | { type: "deal"; playerId: string }
  | NextRoundAction

/** One action, by its type: `ActionOf<"play">`. */
export type ActionOf<T extends Action["type"]> = Extract<Action, { type: T }>

/** How long the board takes to show what a round gave before the break is counted, in seconds: the last trick is taken, the points go to the plates */
export const COUNT_SECONDS = 3

/** The actions a client may send. */
export const CLIENT_ACTIONS = ["bid", "play", "deal"] as const satisfies readonly Action["type"][]

/**
 * What the engine refuses with an `EngineError`, by code. The board turns them into messages (the game's own ones are listed in `ERROR_CODES` of the binding and written in Sanity); the platform already words
 * the shared ones.
 */
export const SKULL_KING_ERROR_CODES = [
  "INVALID_PLAYERS", // the table is not 2 to 8 different players
  "GAME_OVER", // the game is over
  "NOT_YOUR_TURN", // a card played out of turn, or a deal by another player than the next dealer
  "NOT_WAITING", // the game does not wait for this player (a takeover asked for somebody it does not wait for)
  "INVALID_ACTION", // malformed: no type, an unknown type, a missing or mistyped field
  "INVALID_PHASE", // an action of the game, but not one this step takes (a bid during the tricks, a card during the bids, a deal in the middle of a round)
  "UNKNOWN_PLAYER", // the player is not at the table
  "UNKNOWN_CARD", // the card is not in the player's hand
  "INVALID_NUMBER", // a bid that is not a whole number from 0 to the cards dealt to each hand this round
  "INVALID_CHOICE", // the Tigress played without being declared a Pirate or an Escape
  "MUST_FOLLOW_SUIT", // a suited card of another suit than the lead suit, while the hand holds the lead suit (pp. 7–8)
] as const
export type SkullKingErrorCode = (typeof SKULL_KING_ERROR_CODES)[number]

/** Where the game stands: the bids are open, the tricks are played, the round is scored and the next one waits for its deal, or the game is over. */
export type Stage = "bid" | "play" | "between" | "over"

/** A card played to a trick, as everybody sees it: who played it (`null` for Graybeard's ghost), the card, and what the Tigress was declared as. */
export type PublicPlay = { playerId: string | null; card: Face; as?: Declaration }

/** A player at the table, as everybody sees them. */
export type PublicSeat = {
  id: string
  /** How many cards they hold. */
  cards: number
  /** Whether they have bid this round: public, as a fist on the table is (p. 6). */
  hasBid: boolean
  /** Their bid, once every bid is in; `null` before. */
  bid: number | null
  /** The tricks they have taken this round. */
  tricks: number
  /** Once the round is scored, the cards of their tricks that earn a bonus (reading 6); `null` while the round is played. */
  captured: Face[] | null
  /** Their running total. */
  total: number
}

/** What the viewer holds, for a viewer who sits at the table. */
export type Me = {
  id: string
  /** Their hand, face up to them, in the order it was dealt. */
  hand: Face[]
  /** Their own bid while the bids are open, or once they are shown. */
  bid: number | null
  /** The ids of the cards they may play now: none unless it is their turn to play a card. */
  playable: number[]
}

/**
 * What a viewer sees of the step the game is on.
 * - `bid`: the bids are open; `waitingFor` names who has not bid.
 * - `play`: `player` plays a card; `led` is the lead suit of the trick going on (`null` while there is none: no card yet, escapes only, or a character card that leads).
 * - `between`: the round is scored; `dealer` deals the next one.
 * - `over`: the game is over.
 */
export type PublicPhase = { kind: "bid" } | { kind: "play"; player: string; led: Suit | null } | { kind: "between"; dealer: string; clock: boolean } | { kind: "over" }

/** A round of the score sheet, as everybody sees it (p. 14): the cards dealt, then by seat the bids, the tricks taken, the bid points, the bonus scored, the round points and the running totals. */
export type SheetRow = { round: number; cards: number; bids: number[]; tricks: number[]; bidPoints: number[]; bonus: number[]; points: number[]; totals: number[] }

export type PlayerView = {
  options: OptionValues
  /** `null` for a spectator, or a player who is not at the table. */
  me: Me | null
  /** In seat order. */
  players: PublicSeat[]
  /** The running totals, one for each seat in seat order and the same for every viewer: the points of the list of the players in the HUD. */
  standings: Standing[]
  /** The round going on, or the last one between two rounds and once the game is over. */
  round: number
  /** The rounds of a game, ten: a round above it is played off a tie. */
  rounds: number
  /** The cards dealt to each hand this round: the highest bid. */
  cards: number
  /** Who dealt this round. */
  dealer: string
  /** Who leads the first trick of this round: the player on the dealer's left (p. 7). Who leads the trick going on is the player of its first card. */
  firstLeader: string
  /** The trick going on, in the order played. */
  trick: PublicPlay[]
  /** The last trick taken, while it lies in the middle: until the first card of the next trick, and between two rounds until the deal (reading 11). */
  lastTrick: { plays: PublicPlay[]; winner: string | null } | null
  /** At two players, Graybeard's ghost: the cards left in his pile and the tricks he has taken this round. `null` at every other table. */
  ghost: { cards: number; tricks: number } | null
  /** The score sheet, one row for each round scored. */
  sheet: SheetRow[]
  phase: PublicPhase
  results: Results | null
}

/**
 * What happened, as plain data: the client turns it into sentences and animations. A private entry has a `masked` version that holds the fact and never the secret.
 * - `round`: a round was dealt by `dealer`; `leader` leads its first trick; `cards` were dealt to each hand.
 * - `bid`: `by` bid (or bid again). Only `by` reads `amount`: the others read the masked entry.
 * - `bids`: the last bid is in and every bid is shown, by seat (p. 6).
 * - `play`: `by` played `card` (`by` `null`: Graybeard's ghost turned his top card over), the Tigress with what she was declared as.
 * - `trick`: the trick was won by `winner` (`null`: the ghost) with `card`, and taken.
 * - `scored`: the round was scored: the cards dealt, then by seat the bids, the tricks, the bonus scored and the round points.
 * - `tie`: after the tenth round or an extra one, `players` share the highest total: another round is played (reading 4).
 * - `over`: the game is over, `winners` won it.
 */
export type SkullKingEvent =
  | { kind: "round"; number: number; dealer: string; leader: string; cards: number }
  | { kind: "bid"; by: string; amount?: number }
  | { kind: "bids"; bids: number[] }
  | { kind: "play"; by: string | null; card: Face; as?: Declaration }
  | { kind: "trick"; winner: string | null; card: Face }
  | { kind: "scored"; round: number; cards: number; bids: number[]; tricks: number[]; bonus: number[]; points: number[] }
  | { kind: "tie"; players: string[] }
  | { kind: "over"; winners: string[] }

export type SkullKingLogEntry = LogEntry<SkullKingEvent>

/** What a step gives back: the new state and what happened, for the platform to keep (the state keeps no log). */
export type SkullKingStep = Step<State, SkullKingEvent>
