import type { CardFace, LogEntry, NextRoundAction, OptionValues, Results, Standing, Step, Timer, RngPosition } from "@pbgo/engine-kit"
import type { CardKey } from "./catalogue"

/**
 * dnup: the types the engine and the board share.
 *
 * A card is a number in the state: the opaque id it holds right now (`ids` of the engine-kit). What it is comes from the catalogue (`catalogue.ts`), and
 * the way up it is held from `turned`, both aligned with the catalogue: neither is ever stored with the card (lean state). The views show a card as a
 * `Face`: its id, its key, its way up and the value that gives it.
 *
 * Hidden: the hands, cards and ways up, to everybody but their owner. Public: the sets on the table, the size of the discard pile (face down), who
 * holds how many cards, the letter tokens and the rounds won.
 */

/**
 * A place on the table where a set lies: the seat of the player it lies in front of, and the area. One area, 0, at three to five players; two at two
 * players, 0 for Play Area 1 and 1 for Play Area 2 (p. 2).
 */
export type Place = { seat: number; area: number }

/**
 * The state holds ids and numbers only. Every order comes from an array (`seats`, the hands, the sets, the discard), never from the keys of an object:
 * the state is stored as `jsonb`, which does not keep them.
 *
 * Each card of the table is in exactly one place: a hand, a set or the discard. The cards that the number of players takes out of the game (`symbolsOut`)
 * are in none, for the whole game.
 */
export type State = {
  /** The options of the table, resolved: none. */
  options: OptionValues
  /** Player ids in seat order, clockwise: the player on the left of seat 1 is seat 2. */
  seats: string[]
  /** The letter tokens, or rounds won at two players, that end this game, from the speed of the table (`goalFor`). Absent for a table set up with none: the rulebook's. */
  goal?: number
  /** `ids[card]` is the id the card at index `card` of the catalogue holds. */
  ids: number[]
  /** `turned[card]`: the card at index `card` of the catalogue is held with its bottom number active (the other way up from the sheet). */
  turned: boolean[]
  /** Saved position of the stream of the shuffles and of the ways up of a deal. */
  rng: RngPosition
  /** Saved position of the side stream of the ids: the new ids of the cards that go from the table into a hand. */
  idsRng: RngPosition
  /** The number of the round going on, or of the last one between two rounds. */
  round: number
  /** By seat: the cards in hand, in the order they came. */
  hands: number[][]
  /** By seat, then by area: the set in front of the player, its cards in the order they came; `[]` where none lies. */
  areas: number[][][]
  /** The discard pile, top first, face down. */
  discard: number[]
  /** The turn going on: its player and the area it is for. Between two rounds and once the game is over, the last one. */
  turn: Place
  /** The seats that played the last cards from their hand this round, in that order: two end a round at three to five players, one at two. */
  finishers: number[]
  /** The clock of the break between two rounds, from the action that ended a round to the deal of the next: nobody is waited for while it runs. Absent for a round that ended with no clock (its winner deals). */
  break?: Timer
  /** By seat: the letter tokens they hold (three to five players), or the rounds they won (two players). */
  won: number[]
}

/**
 * What a player can do. A set on the table is aimed at by the player it lies in front of (`target`, their id) and its area (`area`, 0 when left out).
 * - `play` (A): put a set of `cards` of their hand, all of one active value, in front of them, in the area of the turn.
 * - `add` (B): add `card` of their hand to the set in front of an opponent, `target`, in `area`.
 * - `take` (C): take the set in front of an opponent, `target`, in `area`, into their hand.
 * - `rotate` (D): turn every card of their hand.
 * - `deal`: between two rounds, the winner of the round deals the next one.
 */
export type Action =
  | { type: "play"; playerId: string; cards: number[] }
  | { type: "add"; playerId: string; card: number; target: string; area?: number }
  | { type: "take"; playerId: string; target: string; area?: number }
  | { type: "rotate"; playerId: string }
  | { type: "deal"; playerId: string }
  | NextRoundAction

/** One action, by its type: `ActionOf<"play">`. */
export type ActionOf<T extends Action["type"]> = Extract<Action, { type: T }>

/** The actions a client may send. */
/** How long the board takes to show how a round ended before the break is counted, in seconds: the last set lands, the token goes to the winner */
export const COUNT_SECONDS = 2

export const CLIENT_ACTIONS = ["play", "add", "take", "rotate", "deal"] as const satisfies readonly Action["type"][]

/**
 * What the engine refuses with an `EngineError`, by code: the shared ones, which the platform words, and the game's own, which the binding lists in
 * `ERROR_CODES` and whose messages are written in the game's Sanity.
 */
export const DNUP_ERROR_CODES = [
  "INVALID_PLAYERS", // the table is not 2 to 5 different players
  "GAME_OVER", // the game is over
  "NOT_YOUR_TURN", // the action belongs to another player (or to nobody)
  "NOT_WAITING", // the game does not wait for this player (a takeover asked for somebody it does not wait for)
  "INVALID_ACTION", // malformed: not an action of the game, or a field missing or of the wrong type
  "INVALID_PHASE", // a turn's action between two rounds, or a deal while a round goes on
  "UNKNOWN_CARD", // a card that is not in the player's hand
  "INVALID_TARGET", // no set of an opponent lies at the place aimed at: the player's own, an empty area, a player or an area that is not at the table
  "MIXED_VALUES", // the cards played do not share one active value: they are not a set (p. 1)
  "SET_TOO_LOW", // a set of the same size and a value as high or higher is on the table (p. 1, action A)
  "VALUE_MISMATCH", // the card added does not have the value of the set (p. 2, action B)
  "ADD_TOO_LOW", // the set a card is added to meets a set of its new size and a value as high or higher (p. 2, action B)
] as const
export type DnupErrorCode = (typeof DNUP_ERROR_CODES)[number]

/** A card as a viewer who may see it sees it: its id, its key, the way up it is held and the value that gives it (its active value). */
export type Face = CardFace<CardKey> & { turned: boolean; value: number }

/** A set on the table, as an action aims at it: the player it lies in front of and its area. */
export type SetRef = { target: string; area: number }

/**
 * What a player may do on their turn, as the board offers it: what `apply` accepts, from the hand and the table as they are.
 * - `play` (A): for each active value of the hand, in increasing order, the sizes of a set of that value that may be played now (a value with none is left out).
 * - `add` (B): each set in front of an opponent that a card of the hand may be added to, with the cards that may (those of its value).
 * - `take` (C): the sets in front of an opponent, which may always be taken.
 * Rotating the hand (D) is always possible. The sets come seat after seat in seat order, then area after area.
 */
export type Moves = { play: { value: number; sizes: number[] }[]; add: (SetRef & { cards: number[] })[]; take: SetRef[] }

/**
 * What a viewer sees of the moment.
 * - `turn`: `player` takes an action, for `area` (at two players: 0 for Play Area 1, 1 for Play Area 2; always 0 at three to five).
 * - `between`: the round is over; `dealer`, its winner, deals the next one. `finishers` played the last cards from their hand, in that order.
 * - `over`: the game is over.
 */
export type PublicPhase = { kind: "turn"; player: string; area: number } | { kind: "between"; dealer: string; finishers: string[]; clock: boolean } | { kind: "over" }

/** A player at the table, as everybody sees them. */
export type PublicSeat = {
  id: string
  /** How many cards they hold: the others see the backs, never the values nor which way the cards are turned. */
  hand: number
  /** By area: the set in front of them, its cards in the order they came, face up; `[]` where none lies. */
  sets: Face[][]
  /** The letter tokens they hold (three to five players), or the rounds they won (two). */
  won: number
  /** When they played the last cards from their hand this round: 1 for the first, 2 for the second; `null` while they hold cards. */
  finished: number | null
}

export type PlayerView = {
  options: OptionValues
  /** The viewer at the table, with their hand and what they may do now (`moves`, on their turn only); `null` for a spectator. */
  me: { id: string; hand: Face[]; moves: Moves | null } | null
  /** In seat order. */
  players: PublicSeat[]
  /** What each seat has won (letter tokens, or rounds at two players), one for each seat in seat order and the same for every viewer: the points of the list of the players in the HUD. */
  standings: Standing[]
  /** How many cards lie in the discard pile, face down. */
  discard: number
  /** The number of the round going on, or of the last one. */
  round: number
  /** How many areas each player has: 1, or 2 at two players. */
  areas: number
  /** What wins the game: 4 letter tokens, or 2 rounds at two players. */
  target: number
  phase: PublicPhase
  results: Results | null
}

/**
 * What happened, as plain data: the client turns it into sentences and animations. Everything is public but the new ids of the cards that go into a hand,
 * which only their owner reads (`fresh`, in an entry addressed to them; the others read it without).
 * - `round`: round `number` is dealt; `first` holds the star card and begins.
 * - `discard`: the set in front of `by`, in `area`, goes to the discard pile: at the start of their turn, or, for the first player out of cards, when their turn would have come.
 * - `play` (A): `by` puts `cards` in front of them, in `area`.
 * - `add` (B): `by` adds `card` to the set in front of `target`, in `area`.
 * - `take` (C): `by` takes the set in front of `target`, in `area`, into their hand, each card rotated: `cards` as they lay, `fresh` their new ids, for `by` alone.
 * - `rotate` (D): `by` turns every card of their hand.
 * - `beaten`: a higher set of the same size sends the set in front of `owner`, in `area`, off the table: back into their hand, each card rotated (`to: "hand"`; `fresh`, their new ids, for `owner` alone), or to the discard pile when `owner` has played their last cards (`to: "discard"`).
 * - `finish`: `by` has played the last cards from their hand, the `place`th this round, and wins `won` (2 or 1 letter tokens, or the round at two players: 1).
 * - `end`: round `round` is over; `finishers` played their last cards, in that order.
 * - `over`: the game is over.
 */
export type DnupEvent =
  | { kind: "round"; number: number; first: string }
  | { kind: "discard"; by: string; area: number; cards: Face[] }
  | { kind: "play"; by: string; area: number; cards: Face[] }
  | { kind: "add"; by: string; target: string; area: number; card: Face }
  | { kind: "take"; by: string; target: string; area: number; cards: Face[]; fresh?: number[] }
  | { kind: "rotate"; by: string }
  | { kind: "beaten"; owner: string; area: number; cards: Face[]; to: "hand" | "discard"; fresh?: number[] }
  | { kind: "finish"; by: string; place: number; won: number }
  | { kind: "end"; round: number; finishers: string[] }
  | { kind: "over"; winners: string[] }

export type DnupLogEntry = LogEntry<DnupEvent>

/** What a step gives back: the new state and what happened, for the platform to keep (the state keeps no log). */
export type DnupStep = Step<State, DnupEvent>
