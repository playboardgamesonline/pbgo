import type { LogEntry, OptionValues, Results, Standing, Step, RngPosition } from "@pbgo/engine-kit"
import type { CardNumber } from "./catalogue"
import type { Mode } from "./options"

/**
 * Trio: the types the engine and the board share.
 *
 * A card is a number in the state: the opaque id it holds (`ids` of the engine-kit). What it is, its number, comes from the catalogue (`catalogue.ts`),
 * which is constant and never stored (lean state). A view shows a card whose number the viewer may see as a `Face`, its id and its number.
 *
 * What is hidden: each hand from everybody but its holder, and every face-down card of the middle from everybody (leaflet pp. 2–3). A card revealed is
 * face up for everybody until it goes back, and once it is back its number is shown nowhere again, in the view or in the log (the readings validated with the
 * spec, 4, and with the plan, 6).
 */

/** An end of a hand: its lowest or its highest number, the only cards of a hand that can be revealed (p. 3). */
export type End = "lowest" | "highest"
export const ENDS = ["lowest", "highest"] as const satisfies readonly End[]

/** A card face up on the table: where it came from, a place of the middle, or the end of the hand of a seat. */
export type Shown = { card: number; place: number } | { card: number; seat: number; end: End }

/**
 * The state holds ids and numbers only. Every order comes from an array (`seats`, the hands, the places of the middle, the cards on show, the trios won),
 * never from the keys of an object: the state is stored as `jsonb`, which does not keep them.
 *
 * Each id of `ids` is in exactly one place: a hand, a place of the middle, the cards on show (`shown`) or the trios won (`won`).
 */
export type State = {
  /** The options of the table, resolved: the mode (`spicy`). */
  options: OptionValues
  /** Player ids in seat order, clockwise: play goes from a seat to the next. */
  seats: string[]
  /** `ids[card]` is the id the card at index `card` of the catalogue holds. None is reissued: a card never changes place, it only goes back where it was. */
  ids: number[]
  /** Saved position of the stream of the shuffle, of the draw of the first player and of the guesses of an absent player. */
  rng: RngPosition
  /** By seat: the ids of the hand, sorted by number, then by id, lowest first, for the whole game (p. 2). */
  hands: number[][]
  /** By place, as they were laid: the id lying face down there; `null` while that card is face up in `shown`, and for good once it is won (reading 3). */
  middle: (number | null)[]
  /**
   * The cards face up on the table, in the order they were revealed: the cards of the turn in progress, all of one number, or, once a turn has ended on two
   * different numbers, the cards of that turn, which stay on show until the next player reveals their first card, which puts them back first (reading 6).
   */
  shown: Shown[]
  /** By seat: the ids of the trios won, three by three, in the order they were won. */
  won: number[][]
  /** The seat whose turn it is; once the game is over, the winner's. */
  turn: number
}

/**
 * What a player can do: on their turn, reveal one card (pp. 3–4), as many times as the turn goes on.
 * - `reveal { place }`: the face-down card at that place of the middle (A).
 * - `reveal { target, end }`: the lowest or the highest card of the hand of `target`, any player of the table, the player themselves included (B).
 */
export type Action = { type: "reveal"; playerId: string; place: number } | { type: "reveal"; playerId: string; target: string; end: End }

/** The actions a client may send. */
export const CLIENT_ACTIONS = ["reveal"] as const satisfies readonly Action["type"][]

/**
 * What the engine refuses with an `EngineError`, by code: the shared codes, which the platform words, and the game's own, which the binding lists in
 * `ERROR_CODES` and whose messages are written in Sanity.
 */
export const TRIO_ERROR_CODES = [
  "INVALID_PLAYERS", // the table is not 3 to 6 different players
  "GAME_OVER", // the game is over
  "INVALID_ACTION", // malformed: not an action of the game, a field of the wrong type, or both a place and a hand named, or neither
  "UNKNOWN_PLAYER", // the player does not sit at the table
  "NOT_YOUR_TURN", // a card revealed by a player whose turn it is not
  "NOT_WAITING", // the game does not wait for this player (a takeover asked for somebody it does not wait for)
  "INVALID_TARGET", // the hand named is not the hand of a player of the table
  "INVALID_CHOICE", // the end named is neither the lowest nor the highest
  "INVALID_NUMBER", // the place named is not a place of the middle
  "EMPTY_PLACE", // no card lies at that place of the middle any more: it was won in a trio (reading 3)
  "FACE_UP", // the card at that place of the middle is already face up in this turn
  "EMPTY_HAND", // that hand holds no card (p. 4; FAQ 7)
] as const
export type TrioErrorCode = (typeof TRIO_ERROR_CODES)[number]

/** How the winner won (p. 5): any three trios (Simple), two connected trios (Spicy), or the 7 trio (either mode). */
export type Goal = "trios" | "connected" | "sevens"

/** A card a viewer may see: its id and its number. */
export type Face = { id: number; number: CardNumber }

/** Where a card on show came from, as a view and the log say it: a place of the middle, or the end of the hand of a player. */
export type Source = { place: number } | { player: string; end: End }

/** A card on show, face up, and where it came from. */
export type ShownCard = { card: Face; from: Source }

/** A place of the middle: `null` once its card is won, `{ face: null }` face down, `{ face }` face up. */
export type MiddleSlot = { face: Face | null } | null

/** A player as every viewer reads them, in seat order. */
export type PublicSeat = {
  id: string
  /** The cards of their hand, as the next card revealed finds it: the cards of a turn that failed counted back in. */
  cards: number
  /** The hand, lowest first, for its holder, and for everybody once the game is over (reading 9); `null` otherwise. */
  hand: Face[] | null
  /** The trios won, face up for everybody, in the order won, three cards each. */
  trios: Face[][]
}

/** The end of a game: the winner at rank 1 and the others ranked by the trios they won (reading 5), and how the winner won. */
export type TrioResults = Results & { goal: Goal }

export type PlayerView = {
  options: OptionValues
  /** The mode of the table, the same for every seat (p. 2). */
  mode: Mode
  /** The viewer's id when they are at the table, `null` for a spectator or a stranger. */
  me: string | null
  /** Whose turn it is, `null` once the game is over. */
  turn: string | null
  /** In seat order. */
  players: PublicSeat[]
  /** By place, as the next card revealed finds it. Once the game is over, every card left face up. */
  middle: MiddleSlot[]
  /** The cards revealed in the turn in progress, in the order revealed. */
  shown: ShownCard[]
  /**
   * The cards of a turn that has just ended on two different numbers, in the order revealed, until the next player reveals their first card (reading 6): they
   * are back in their places in `players` and `middle` already, and the board shows them a moment before it turns them back. Empty otherwise.
   */
  missed: ShownCard[]
  /** The trios each player has won, in seat order, the same for every viewer. */
  standings: Standing[]
  results: TrioResults | null
}

/**
 * What happened, as plain data: the client turns it into sentences and animations. Everything is public, and nothing says the number of a card that may go
 * back into hiding (reading 4): a reveal says who revealed and from where; the number of a trio is public, its cards lying face up.
 * - `start`: `first` plays the first turn, drawn from the seed.
 * - `reveal`: `by` turns a card face up, from a place of the middle or from an end of a hand.
 * - `miss`: the turn of `by` ended on two different numbers: its cards go back.
 * - `trio`: `by` takes the trio of `number`.
 * - `end`: `winner` reached `goal`, and the game is over.
 */
export type TrioEvent =
  | { kind: "start"; first: string }
  | { kind: "reveal"; by: string; from: Source }
  | { kind: "miss"; by: string }
  | { kind: "trio"; by: string; number: CardNumber }
  | { kind: "end"; winner: string; goal: Goal }

export type TrioLogEntry = LogEntry<TrioEvent>

/** What a step gives back: the new state and what happened, for the platform to keep (the state keeps no log). */
export type TrioStep = Step<State, TrioEvent>
