import type { CardFace, LogEntry, OptionValues, Results, Standing, Step } from "@pbgo/engine-kit"

/**
 * Flip 7: With a Vengeance: the types the engine and the board share. Taken from Flip 7's engine (`games/flip-7/packages/engine/src/types.ts`) and
 * adapted to this deck: the line of a player holds Number, Special Number and Modifier cards; an Action card is used once and goes to the discard
 * pile; and a player who has stayed is still in play, the target of the cards of the others.
 *
 * A card is a number in the state: the opaque id it holds right now (`ids` of the engine-kit). What it is (its face) comes from the catalogue of
 * the game (`catalogue.ts`), which is constant and never stored (lean state, PLT-45). The views show a card as a `CardFace` of the kit: its id and
 * its face key (a key of `CARDS`, e.g. "number-7", "lucky-13" or "steal").
 *
 * Every card is turned face up the moment it is drawn. The one hidden thing is the draw pile, so the views only say how big it is and which faces
 * it still holds.
 */

/**
 * Where a player stands in the round.
 * - `active`: still in: they hit or stay at their turn.
 * - `stayed`: takes no more cards and has no more turns. Their line is still in play: the Modifier cards of the others still reach it.
 * - `busted`: two Number cards of one number in their line. Out of the round, with nothing; their line is out of play.
 */
export type Status = "active" | "stayed" | "busted"

/**
 * What the round is busy with: a stack, whose last frame is the one the game works on. The engine plays every frame by itself until it needs a
 * player (`run` in `round.ts`), so between two moves the stack is settled: it is empty (no round is going on), or its last frame is a `turn` that
 * waits for its player or a `resolve` that waits for the holder of a card. `seat` is always an index of `State.seats`.
 *
 * - `deal`: the opening deal. `given` players were dealt their card so far: the player on the left of the Dealer first, the Dealer last.
 * - `turn`: `seat` hits or stays. Once `acted`, the game settles what the move set off, then the turn passes on.
 * - `resolve`: `seat` holds the Action or Modifier card `card` and chooses where it goes.
 */
export type Frame = { kind: "deal"; given: number } | { kind: "turn"; seat: number; acted: boolean } | { kind: "resolve"; seat: number; card: number }

/** One frame, by its kind: `FrameOf<"resolve">`. */
export type FrameOf<K extends Frame["kind"]> = Extract<Frame, { kind: K }>

/** What the end screen tells about a player, besides the points. By seat. */
export type SeatStats = { busts: number; flip7: number }

/**
 * The state holds ids and numbers only. Every order comes from an array (`seats`, the piles, the lines), never from the keys of an object: the
 * state is stored as `jsonb`, which does not keep them.
 *
 * Each id of `ids` is in exactly one place: the draw pile, the discard pile, a line, or the `card` of a frame.
 */
export type State = {
  /** The options of the table, resolved. */
  options: OptionValues
  /** Player ids in seat order, clockwise: the player on the left of seat 3 is seat 4. */
  seats: string[]
  /** `ids[card]` is the id the card at index `card` of the catalogue holds. */
  ids: number[]
  /** Saved position of the stream of the shuffles (and of the first Dealer). */
  rng: number
  /** Saved position of the side stream that gives new ids to the cards shuffled back into the draw pile. */
  idsRng: number
  /** The draw pile, top first. The only hidden thing of the game. */
  deck: number[]
  /** The discard pile, top first. Every card in it was face up. */
  discard: number[]
  /** Seat of the Dealer: who deals the round that is going on or, between two rounds, the next one. */
  dealer: number
  /** The cards in front of each seat, in the order they came. After a round they stay there until the next deal sweeps them up. */
  lines: number[][]
  /** By seat. */
  status: Status[]
  stack: Frame[]
  /** What each seat scored in every finished round: `rounds[round][seat]`. The totals come from it (`sumRounds`). */
  rounds: number[][]
  /** By seat. */
  stats: SeatStats[]
}

/**
 * What a player can do.
 * - `hit`: take the top card of the draw pile (their turn).
 * - `stay`: take no more cards this round (their turn, with at least one card in front of them).
 * - `target`: the player the card they hold is played on. `target` is a player id.
 * - `deal`: between two rounds, the new Dealer deals the next one (the board sends it by itself, with no button).
 */
export type Action =
  | { type: "hit"; playerId: string }
  | { type: "stay"; playerId: string }
  | { type: "target"; playerId: string; target: string }
  | { type: "deal"; playerId: string }

/** One action, by its type: `ActionOf<"target">`. */
export type ActionOf<T extends Action["type"]> = Extract<Action, { type: T }>

/** The actions a client may send. */
export const CLIENT_ACTIONS = ["hit", "stay", "target", "deal"] as const satisfies readonly Action["type"][]

/**
 * What the engine refuses with an `EngineError`, by code. The platform words the shared ones (`SHARED_ERROR_CODES` of the kit); the game's own are
 * listed in `ERROR_CODES` of the binding and worded in its Sanity.
 */
export const VENGEANCE_ERROR_CODES = [
  "INVALID_PLAYERS", // the table is not 3 to 8 different players
  "GAME_OVER", // the game is over
  "NOT_YOUR_TURN", // the action belongs to another player (or to nobody)
  "NOT_WAITING", // the game does not wait for this player (a takeover asked for somebody it does not wait for)
  "INVALID_ACTION", // malformed, or not an action of the current step
  "INVALID_TARGET", // the player is missing, is not at the table, or cannot get this card
  "CANNOT_STAY", // nothing in front of the player: they must hit
] as const
export type VengeanceErrorCode = (typeof VENGEANCE_ERROR_CODES)[number]

/**
 * What a viewer sees of the round's decision.
 * - `turn`: `player` hits or stays; `canStay` is false while they have nothing in front of them.
 * - `target`: `player` holds `card` and chooses among `targets` (player ids, in seat order).
 * - `between`: the round is over, `dealer` deals the next one.
 * - `over`: the game is over.
 */
export type PublicPhase =
  | { kind: "turn"; player: string; canStay: boolean }
  | { kind: "target"; player: string; card: CardFace; targets: string[] }
  | { kind: "between"; dealer: string }
  | { kind: "over" }

/** A player at the table, as everybody sees them. */
export type PublicSeat = {
  id: string
  /** In front of them, in the order the cards came: the Number, Special Number and Modifier cards. */
  cards: CardFace[]
  status: Status
  /** What the cards in front of them are worth if the round ended now: nothing once busted. */
  score: number
  /** The points of the finished rounds. */
  total: number
}

export type PlayerView = {
  options: OptionValues
  /** The viewer's id when they are at the table, `null` for a spectator. Nothing in the view depends on it: no hand is hidden. */
  me: string | null
  /** In seat order. */
  players: PublicSeat[]
  /** The total of each seat, one for each seat in seat order and the same for every viewer: the points of the list of the players in the HUD. */
  standings: Standing[]
  /** The Dealer: of the round going on, or of the next one between two rounds. */
  dealer: string
  /** The draw pile: its size, and how many of each face it still holds (what is neither in front of anyone, nor held, nor on the discard pile). */
  deck: { size: number; counts: { type: string; count: number }[] }
  /** Top first. */
  discard: CardFace[]
  /** The number of the round going on, or of the last one once it is over. */
  round: number
  /** What each seat scored in every finished round, `rounds[round][seat]`. */
  rounds: number[][]
  /** The score that ends the game. */
  target: number
  phase: PublicPhase
  results: Results | null
}

/**
 * What happened, as plain data: the client turns it into sentences and animations. Nothing is hidden, so every entry is public (no `to`, no
 * `masked`).
 * - `draw`: a card is turned over for `by`, dealt (`deal`) or after a hit (`hit`).
 * - `stay`: `by` stays; `points` is what their line is worth then.
 * - `play`: the Action or Modifier card `card` is played by `by` on `target`.
 * - `bust`: `card` came to the line of `by` and busted it.
 * - `discarded`: `cards` go to the discard pile with no effect: an Action or Modifier card with nobody to play it on.
 */
export type VengeanceEvent =
  | { kind: "round"; number: number; dealer: string }
  | { kind: "draw"; by: string; card: CardFace; how: "deal" | "hit" }
  | { kind: "stay"; by: string; points: number }
  | { kind: "play"; by: string; target: string; card: CardFace }
  | { kind: "bust"; by: string; card: CardFace }
  | { kind: "discarded"; by: string; cards: CardFace[] }
  | { kind: "reshuffle" }
  | { kind: "flip7"; by: string }
  | { kind: "end"; scores: number[] }
  | { kind: "over"; winners: string[] }

export type VengeanceLogEntry = LogEntry<VengeanceEvent>

/** What a step gives back: the new state and what happened, for the platform to keep (the state keeps no log). */
export type VengeanceStep = Step<State, VengeanceEvent>
