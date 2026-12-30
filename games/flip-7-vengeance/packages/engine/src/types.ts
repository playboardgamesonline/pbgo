import type { CardFace, LogEntry, NextRoundAction, OptionValues, Results, Standing, Step, Timer, RngPosition } from "@pbgo/engine-kit"

/**
 * Flip 7: With a Vengeance: the types the engine and the board share. Taken from Flip 7's engine (`games/flip-7/packages/engine/src/types.ts`) and
 * adapted to this deck: the line of a player holds Number, Special Number and Modifier cards; an Action card is used once and goes to the discard
 * pile; the cards of a line can be taken, swapped and discarded; and a player who has stayed is still in play, the target of the cards of the others.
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
 * - `stayed`: takes no more cards and has no more turns, by choice or because a Just One More made them stay. Their line is still in play: its
 *   cards can be taken, swapped or discarded, and the cards forced on them can make them bust or make a Flip 7 (pp. 9–11).
 * - `busted`: two Number cards of one number in their line. Out of the round, with nothing; their line is out of play.
 */
export type Status = "active" | "stayed" | "busted"

/**
 * What the round is busy with: a stack, whose last frame is the one the game works on. The engine plays every frame by itself until it needs a
 * player (`run` in `round.ts`), so between two moves the stack is settled: it is empty (no round is going on), or its last frame is a `turn` that
 * waits for its player, a `resolve` that waits for the holder of a card or a `steal` that waits for the player who steals. `seat` is always an
 * index of `State.seats`.
 *
 * - `deal`: the opening deal. `given` players were dealt their card so far: the player on the left of the Dealer first, the Dealer last.
 * - `turn`: `seat` hits or stays. Once `acted`, the game settles what the move set off, then the turn passes on.
 * - `resolve`: `seat` holds the Action or Modifier card `card` and chooses where it goes: a player (a Modifier card, a Just One More, a Flip
 *   Four, a Steal), two cards to swap (a Swap) or a card to discard (a Discard).
 * - `steal`: `seat` was given the Steal `card` and chooses the card they take. The Steal waits with them until it is taken.
 * - `more`: a Just One More was played on `seat`. While it holds `card` the player has still to take their card; once it is taken the Just One
 *   More goes to the discard pile (`card` is null) and, when what the card set off is settled, the player stays.
 * - `flip`: a Flip Four was played on `seat`, who still has `remaining` cards to flip. `held` are the Action and Modifier cards flipped on the
 *   way, set aside until the four cards are done. `card` is the Flip Four while the cards are flipped, and null once they are: it is then on the
 *   discard pile, and the cards set aside are resolved one by one.
 */
export type Frame =
  | { kind: "deal"; given: number }
  | { kind: "turn"; seat: number; acted: boolean }
  | { kind: "resolve"; seat: number; card: number }
  | { kind: "steal"; seat: number; card: number }
  | { kind: "more"; seat: number; card: number | null }
  | { kind: "flip"; seat: number; card: number | null; remaining: number; held: number[] }

/** One frame, by its kind: `FrameOf<"resolve">`. */
export type FrameOf<K extends Frame["kind"]> = Extract<Frame, { kind: K }>

/** What the end screen tells about a player, besides the points. By seat. */
export type SeatStats = { busts: number; flip7: number }

/**
 * The state holds ids and numbers only. Every order comes from an array (`seats`, the piles, the lines), never from the keys of an object: the
 * state is stored as `jsonb`, which does not keep them.
 *
 * Each id of `ids` is in exactly one place: the draw pile, the discard pile, a line, or the `card` or the `held` list of a frame.
 */
export type State = {
  /** The options of the table, resolved. */
  options: OptionValues
  /** Player ids in seat order, clockwise: the player on the left of seat 3 is seat 4. */
  seats: string[]
  /** The points that end this game, from the speed of the table (`goalFor`). Absent for a table set up with none: the rulebook's. */
  goal?: number
  /** `ids[card]` is the id the card at index `card` of the catalogue holds. */
  ids: number[]
  /** Saved position of the stream of the shuffles (and of the first Dealer). */
  rng: RngPosition
  /** Saved position of the side stream that gives new ids to the cards shuffled back into the draw pile. */
  idsRng: RngPosition
  /** The draw pile, top first. The only hidden thing of the game. */
  deck: number[]
  /** The discard pile, top first. Every card in it was face up. */
  discard: number[]
  /** Seat of the Dealer: who deals the round that is going on or, between two rounds, the next one. */
  dealer: number
  /** The clock of the break between two rounds, from the action that ended a round to the deal of the next: nobody is waited for while it runs. Absent for a round that ended with no clock (its Dealer deals). */
  break?: Timer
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
 * - `stay`: take no more cards this round (their turn, with at least one card in front of them and no Zero).
 * - `target`: the player the Modifier card, the Just One More, the Flip Four or the Steal they hold is played on. `target` is a player id.
 * - `steal`: the card they take with the Steal played on them, a card of the line of another player who has not busted.
 * - `swap`: the two cards the Swap they hold exchanges, of two different lines of players who have not busted.
 * - `discard`: the card the Discard they hold sends to the discard pile, of the line of a player who has not busted.
 * - `deal`: between two rounds, the new Dealer deals the next one, for a round that ended with no clock.
 * - `nextRound`: the clock's, at the end of the break between two rounds (`NextRoundAction` of the kit); no player sends it.
 */
export type Action =
  | { type: "hit"; playerId: string }
  | { type: "stay"; playerId: string }
  | { type: "target"; playerId: string; target: string }
  | { type: "steal"; playerId: string; card: number }
  | { type: "swap"; playerId: string; cards: number[] }
  | { type: "discard"; playerId: string; card: number }
  | { type: "deal"; playerId: string }
  | NextRoundAction

/** How long the board takes to show what a round gave before the break is counted, in seconds: the points go to the plates */
export const COUNT_SECONDS = 2

/** One action, by its type: `ActionOf<"target">`. */
export type ActionOf<T extends Action["type"]> = Extract<Action, { type: T }>

/** The actions a client may send. */
export const CLIENT_ACTIONS = ["hit", "stay", "target", "steal", "swap", "discard", "deal"] as const satisfies readonly Action["type"][]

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
  "INVALID_CHOICE", // the card cannot be taken, swapped or discarded, or the two cards of a Swap are not of two different lines
  "CANNOT_STAY", // nothing in front of the player: they must hit
  "MUST_HIT", // The Zero is in the player's line: they must hit
] as const
export type VengeanceErrorCode = (typeof VENGEANCE_ERROR_CODES)[number]

/**
 * What a viewer sees of the round's decision.
 * - `turn`: `player` hits or stays; `canStay` is false while they have nothing in front of them or hold The Zero.
 * - `target`: `player` holds `card` and chooses among `targets` (player ids, in seat order). With a Steal they can use themselves, `cards` are the ones they
 *   may take at once with the action `steal`; it is empty for any other card.
 * - `steal`: `player` was given the Steal `card` and takes one of `cards` (ids of the lines of the others, in seat order then line order).
 * - `swap`: `player` holds the Swap `card` and exchanges two of `cards`, of two different lines.
 * - `discard`: `player` holds the Discard `card` and sends one of `cards` to the discard pile.
 * - `between`: the round is over. With a `clock` the break runs and the clock deals the next round; without one `dealer` deals it.
 * - `over`: the game is over.
 */
export type PublicPhase =
  | { kind: "turn"; player: string; canStay: boolean }
  | { kind: "target"; player: string; card: CardFace; targets: string[]; cards: number[] }
  | { kind: "steal"; player: string; card: CardFace; cards: number[] }
  | { kind: "swap"; player: string; card: CardFace; cards: number[] }
  | { kind: "discard"; player: string; card: CardFace; cards: number[] }
  | { kind: "between"; dealer: string; clock: boolean }
  | { kind: "over" }

/** A player at the table, as everybody sees them. */
export type PublicSeat = {
  id: string
  /** In front of them, in the order the cards came: the Number, Special Number and Modifier cards. */
  cards: CardFace[]
  /** The Action and Modifier cards flipped during a Flip Four played on them, set aside until its four cards are done. */
  held: CardFace[]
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
 * - `draw`: a card is turned over for `by`: dealt (`deal`), after a hit (`hit`), during a Flip Four (`flip`) or forced by a Just One More (`more`).
 * - `stay`: `by` stays, of their own choice or after a Just One More; `points` is what their line is worth then.
 * - `play`: the Action or Modifier card `card` is played by `by` on `target`.
 * - `steal`: `by` takes `card` from the line of `from`.
 * - `swap`: `by` exchanges the two `cards`: the first leaves the line of `players[0]` for the line of `players[1]`, the second goes the other way.
 * - `remove`: `by` sends `card` of the line of `from` to the discard pile (a Discard).
 * - `unlucky`: the Unlucky 7 came to the line of `by`, and `cards`, the other cards of the line, went to the discard pile.
 * - `bust`: `card` came to the line of `by` and busted it.
 * - `discarded`: `cards` go to the discard pile with no effect: an Action card with nothing it can do, or the cards set aside by a Flip Four
 *   whose player busted.
 */
export type VengeanceEvent =
  | { kind: "round"; number: number; dealer: string }
  | { kind: "draw"; by: string; card: CardFace; how: "deal" | "hit" | "flip" | "more" }
  | { kind: "stay"; by: string; points: number }
  | { kind: "play"; by: string; target: string; card: CardFace }
  | { kind: "steal"; by: string; from: string; card: CardFace }
  | { kind: "swap"; by: string; cards: CardFace[]; players: string[] }
  | { kind: "remove"; by: string; from: string; card: CardFace }
  | { kind: "unlucky"; by: string; cards: CardFace[] }
  | { kind: "bust"; by: string; card: CardFace }
  | { kind: "discarded"; by: string; cards: CardFace[] }
  | { kind: "reshuffle" }
  | { kind: "flip7"; by: string }
  | { kind: "end"; scores: number[] }
  | { kind: "over"; winners: string[] }

export type VengeanceLogEntry = LogEntry<VengeanceEvent>

/** What a step gives back: the new state and what happened, for the platform to keep (the state keeps no log). */
export type VengeanceStep = Step<State, VengeanceEvent>
