import type { CardFace, LogEntry, OptionValues, Results, Standing, Step, NextRoundAction, Timer, RngPosition } from "@pbgo/engine-kit"
import type { CardKey, ColorKey } from "./catalogue"

/**
 * Odin: the types the engine and the board share.
 *
 * A card is a number in the state: the opaque id it holds (`ids` of the engine-kit). What it is (its colour and its number) comes from the catalogue of the game
 * (`catalogue.ts`), which is constant and never stored (lean state). A view shows a card as a `Face` (its id and its key) only to a viewer who may see it; a hand
 * the viewer may not see is a count. An id changes only when a new deal is dealt, every card at once: an id is only ever shown with its face, so there is nothing to follow it by.
 *
 * Hidden: the hands of the other players and the cards set aside at the deal. Public: the set in the middle, the counts of the discard and of the cards set aside,
 * the colours out of the game at two players, the points.
 */

/** A card a viewer sees: the id it holds and its key (`card-red-3`), whose colour and number `CARDS` gives. */
export type Face = CardFace<CardKey>

/**
 * The state holds ids and numbers only. Every order comes from an array (`seats`, the hands, the piles), never from the keys of an object: the state is stored as
 * `jsonb`, which does not keep them.
 *
 * Every card in play is in exactly one place: a hand, the middle, the discard or the cards set aside. At two players the cards of the two colours out of the game are
 * in none, and which colours are out is read from that (`colorsOut`). Where the game stands is read from the state too (`phaseOf`): between two deals once a hand is
 * empty, a lead when the middle is empty, else a play on the set in the middle.
 */
export type State = {
  /** The options of the table, resolved (there are none). */
  options: OptionValues
  /** Player ids in seat order, clockwise: the player on the left of seat 3 is seat 4. */
  seats: string[]
  /** The points that end this game, from the speed of the table (`goalFor`). Absent for a table set up with none: the rulebook's. */
  goal?: number
  /** `ids[card]` is the id the card at index `card` of the catalogue holds. */
  ids: number[]
  /** Saved position of the stream of the game: the first player, the colours out at two players, the shuffles. */
  rng: RngPosition
  /** The seat that started the deal going on, or the last one between two deals. */
  starter: number
  /** The seat that plays now; between two deals, the seat that deals the next one and starts it (the left of `starter`). */
  turn: number
  /** By seat: the cards held, in the order they were dealt, the cards picked up at the end. Hidden from the others. */
  hands: number[][]
  /** The set in the middle of the table, highest number first; empty when a round starts. Public. */
  middle: number[]
  /** The passes in a row since the set in the middle was placed. */
  passes: number
  /** The cards discarded this deal, face down: the rest of a set after a pick-up, the set left in the middle at the end of a round. Seen face up before. */
  discard: number[]
  /** The cards set aside face down at the deal, out of play until the next one. Hidden from everybody. */
  aside: number[]
  /** The points of each finished deal, by seat: `scores[deal][seat]`. The totals are their sums, never stored. */
  scores: number[][]
  /** The clock of the break between two deals, from the move that ended a deal to the next deal: nobody is waited for while it runs. A move played with no time deals the next deal at once, so it is never there then. */
  break?: Timer
}

/**
 * What a player can do.
 * - `play`: on your turn, play the cards `cards` (their ids) of your hand: one card on a lead, or your whole hand when it is all of one number or one colour; on the
 *   set in the middle, a set of as many cards or one more that is worth more. `pick` is the card of the set in the middle you take back (its id): needed when that
 *   set has several cards, left out when it has one (you take it) and never given when nothing is taken (a lead, or a play that empties your hand).
 * - `pass`: on your turn, play nothing. Not when you start a round.
 *
 * Nobody deals: the move that ends a deal starts the break between two deals, and the clock deals the next one at its end (`nextRound`, the `NextRoundAction` of the kit, which no player sends).
 */
export type Action = { type: "play"; playerId: string; cards: number[]; pick?: number } | { type: "pass"; playerId: string } | NextRoundAction

/** How long the board takes to show what a deal gave before the break is counted, in seconds: the last set lands, the points go to the plates */
export const COUNT_SECONDS = 2

/** One action, by its type: `ActionOf<"play">`. */
export type ActionOf<T extends Action["type"]> = Extract<Action, { type: T }>

/** The actions a client may send. */
export const CLIENT_ACTIONS = ["play", "pass"] as const satisfies readonly Action["type"][]

/**
 * What the engine refuses with an `EngineError`, by code. The platform words the shared ones; the game's own are listed in `ERROR_CODES` of the binding and worded
 * in Sanity.
 */
export const ODIN_ERROR_CODES = [
  "INVALID_PLAYERS", // the table is not 2 to 6 different players
  "GAME_OVER", // the game is over
  "NOT_YOUR_TURN", // the action belongs to another player (or to nobody)
  "NOT_WAITING", // the game does not wait for this player (a takeover asked for somebody it does not wait for)
  "INVALID_ACTION", // malformed: no list of cards, a card named twice, a card that is not a number
  "INVALID_PHASE", // an action of the game, but not one this moment takes (dealing in the middle of a deal, playing between two deals)
  "UNKNOWN_CARD", // a card is not in the player's hand
  "INVALID_CHOICE", // the card to take back is not one of the set in the middle, is missing when the set has several, or is given when nothing is taken
  "LEAD_ONE_CARD", // a round starts with one card, or with the whole hand when it is all of one number or all of one colour
  "CANNOT_PASS", // the player who starts a round cannot pass: they play a card
  "WRONG_COUNT", // a play on the set in the middle has as many cards as it, or one more
  "NOT_A_SET", // several cards are all of one number or all of one colour
  "TOO_LOW", // the value of the cards played must be higher than the value of the set in the middle
] as const
export type OdinErrorCode = (typeof ODIN_ERROR_CODES)[number]

/** A player at the table, as everybody sees them. */
export type PublicSeat = {
  id: string
  /** How many cards they hold. */
  cards: number
  /** They passed since the set in the middle was placed. */
  passed: boolean
  /** Their points from the finished deals. */
  total: number
}

/** What the viewer holds, for a viewer who sits at the table. */
export type Me = {
  id: string
  /** Their hand, face up to them, in the order it was dealt and the cards picked up at the end. */
  hand: Face[]
  /** On their turn: some play is allowed (on a lead, always). False when it is not their turn, and when passing is all they can do. */
  canPlay: boolean
  /** On their turn, at the start of a round: the whole hand is of one number or one colour, so they may play it all at once and end the deal. */
  wholeHand: boolean
}

/** The set in the middle of the table, face up: its cards highest number first, its value, and who placed it. */
export type PublicMiddle = { cards: Face[]; value: number; by: string }

/**
 * Where the game stands, as everybody sees it.
 * - `lead`: `player` starts a round, in the empty middle: one card, or the whole hand when it is all of one number or one colour.
 * - `follow`: `player` plays on the set in the middle or passes; `passes` have passed in a row since it was placed.
 * - `between`: the break between two deals, which its clock ends; `next` starts the next deal.
 * - `over`: the game is over.
 */
export type PublicPhase =
  | { kind: "lead"; player: string }
  | { kind: "follow"; player: string; passes: number }
  | { kind: "between"; next: string }
  | { kind: "over" }

export type PlayerView = {
  options: OptionValues
  /** `null` for a spectator, or a player who is not at the table. */
  me: Me | null
  /** In seat order. */
  players: PublicSeat[]
  /** The points of each seat from the finished deals, one for each seat in seat order and the same for every viewer: the points of the list of the players in the HUD. */
  standings: Standing[]
  /** The set in the middle, or `null` when a round starts. */
  middle: PublicMiddle | null
  /** The number of the deal going on, or of the last one between two deals. */
  deal: number
  /** The player who started the deal going on, or the last one. */
  starter: string
  /** The points that end the game. */
  target: number
  /** The colours out of the game: two at two players, none otherwise. */
  out: ColorKey[]
  /** How many cards are set aside face down this deal. Which ones is hidden. */
  aside: number
  /** How many cards are discarded this deal, face down. */
  discard: number
  /** The points of every finished deal, `scores[deal][seat]`. */
  scores: number[][]
  phase: PublicPhase
  results: Results | null
}

/**
 * What happened, as plain data: the client turns it into sentences and animations. Every event is public.
 * - `out`: at two players, the colours `colors` are out of the game.
 * - `deal`: the deal `number` was dealt, nine cards each; `starter` starts it; `aside` cards are set aside face down.
 * - `lead`: `by` started a round with `cards` (one card, or the whole hand), worth `value`.
 * - `play`: `by` played `cards`, worth `value`, on the set worth `over`, and took back `picked` (named by its key: it is in their hand now, where nobody sees it),
 *   the rest of that set discarded; `picked` is `null` when the play emptied their hand.
 * - `pass`: `by` passed.
 * - `cleared`: every player but one passed in a row: the set in the middle is discarded and `next`, who placed it, starts the next round.
 * - `end`: the deal is over, `by` played their last card; `scores` are the points of each seat for it, in seat order.
 * - `over`: the game is over, `winners` won it.
 */
export type OdinEvent =
  | { kind: "out"; colors: ColorKey[] }
  | { kind: "deal"; number: number; starter: string; aside: number }
  | { kind: "lead"; by: string; cards: Face[]; value: number }
  | { kind: "play"; by: string; cards: Face[]; value: number; over: number; picked: CardKey | null }
  | { kind: "pass"; by: string }
  | { kind: "cleared"; next: string }
  | { kind: "end"; by: string; scores: number[] }
  | { kind: "over"; winners: string[] }

export type OdinLogEntry = LogEntry<OdinEvent>

/** What a step gives back: the new state and what happened, for the platform to keep (the state keeps no log). */
export type OdinStep = Step<State, OdinEvent>
