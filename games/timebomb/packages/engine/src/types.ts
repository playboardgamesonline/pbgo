import type { CardFace, LogEntry, OptionValues, PlayerResult, Results, SharedScore, Step, RngPosition } from "@pbgo/engine-kit"
import type { TeamKey, WireCounts, WireKey } from "./catalogue"

/**
 * TimeBomb: the types the engine and the board share.
 *
 * A card is a number in the state: the opaque id it holds (`roleIds` and `wireIds`, issued once at setup). What it is comes from the catalogue of the game (`catalogue.ts`), which is constant and never
 * stored (lean state, PLT-45).
 *
 * Hidden: every role but the viewer's own, the role card set aside, and every wire card that lies face down, from everybody, its owner included (rulebook, pp. 8-9). A face-down wire is never shown under
 * its id, so nobody can follow one: a view says which places of a row hold one, and tells its owner how many of each kind they were dealt. Public: the wires cut, face up in the middle of the table, who
 * holds the wire cutters, the round and the wires cut in it, and how many role cards and wire cards of each kind the table uses (pp. 8-11). Everything is shown once the game is over.
 */

/** A role card a viewer sees: the id it holds, its team and the number of its face (the Studio's `role-card-<team>-<face>`). */
export type RoleFace = { id: number; team: TeamKey; face: number }

/** A wire card a viewer sees: the id it holds and its kind, a key of `WIRES` (e.g. "defusing"). */
export type WireFace = CardFace<WireKey>

/** A wire that was cut: the seat whose wire it was, and the wire (its id), which lies face up in the middle of the table from then on. */
export type Cut = { seat: number; wire: number }

/** How a game ends (rulebook, p. 12): every defusing wire in play was found, the bomb was cut, or the fourth round ended with neither. */
export type Ending = "defused" | "exploded" | "time"

/**
 * The state holds ids and numbers only. Every order comes from an array (`seats`, the rows, `cuts`), never from the keys of an object: the state is stored as `jsonb`, which does not keep them.
 *
 * Every id the table uses is in one place: the role of a seat, the role card set aside, a place of a row, or a cut. The cards the table does not use stay in the box (pp. 8-9) and are nowhere.
 * Derived, never stored: who holds the wire cutters, the round, the defusing wires found, how the game ended.
 */
export type State = {
  /** The options of the table, resolved (there are none). */
  options: OptionValues
  /** Player ids in seat order, clockwise: the player on the left of seat 3 is seat 4. */
  seats: string[]
  /** `roleIds[card]` is the id the role card at index `card` of `ROLE_CARDS` holds. */
  roleIds: number[]
  /** `wireIds[card]` is the id the wire card at index `card` of `WIRE_CARDS` holds. One call to `issueIds` made both tables, so no id is held twice. */
  wireIds: number[]
  /** Saved position of the stream of the shuffles (the first player and the faces of the role cards were drawn from it too). */
  rng: RngPosition
  /** The seat that took the wire cutters at setup, before any cut (rulebook, p. 9). */
  first: number
  /** By seat: the role card dealt, for the whole game (p. 8). Hidden from everybody but its player until the end. */
  roles: number[]
  /** At 4 and 7 players, the role card set aside face down, which nobody looks at (p. 8); `null` at the other tables. */
  aside: number | null
  /**
   * By seat: the places of the wire cards dealt in this round, in the order they were dealt, which is the order they lie in face down: the id of a face-down wire, or `null` once it was cut. Nobody,
   * the owner included, knows which wire lies where (p. 9). A new round deals new rows (p. 11).
   */
  wires: (number | null)[][]
  /** The wires cut so far, oldest first: one cut per turn, as many in a round as there are players (pp. 10-11). */
  cuts: Cut[]
}

/**
 * What a player can do.
 * - `cut`: the player who holds the wire cutters cuts a face-down wire of another player (rulebook, p. 10): `target` is that player's id, `position` the place of the wire in the row in front of them,
 *   from 0 for the first dealt. Nobody knows what lies in a place, so the pick is blind; the wire is revealed at once.
 */
export type Action = { type: "cut"; playerId: string; target: string; position: number }

/** The actions a client may send. */
export const CLIENT_ACTIONS = ["cut"] as const satisfies readonly Action["type"][]

/**
 * What the engine refuses with an `EngineError`, by code: the shared codes only, which the platform words, so the binding lists none of its own (`ERROR_CODES` is empty). A refusal is a player's
 * mistake; a bug of the game is a plain error.
 */
export const TIMEBOMB_ERROR_CODES = [
  "INVALID_PLAYERS", // the table is not 4 to 8 different players
  "GAME_OVER", // the game is over: the last defusing wire or the bomb was cut, or the fourth round ended
  "NOT_YOUR_TURN", // the player does not hold the wire cutters (or the action belongs to nobody)
  "NOT_WAITING", // the game does not wait for this player (a takeover asked for somebody it does not wait for)
  "INVALID_ACTION", // malformed: not an action of the game, or a player who is not named
  "INVALID_TARGET", // the player whose wire is cut is missing, is not at the table, is the player themselves (p. 10: never one of your own wires), or has no face-down wire left
  "INVALID_CHOICE", // the place is missing, is not a whole number, or holds no face-down wire in that player's row (it is outside the row, or its wire was cut)
] as const
export type TimeBombErrorCode = (typeof TIMEBOMB_ERROR_CODES)[number]

/** A place of a player's row, as everybody sees it: its wire was cut (`cut`, the place is empty), or one lies there face down, whose face `wire` is shown once the game is over only. */
export type WirePlace = { cut: boolean; wire: WireFace | null }

/** A player at the table, as everybody sees them. */
export type PublicSeat = {
  id: string
  /** The places of the wire cards dealt to them this round, in the order they lie (p. 9): which still hold a wire, and none of what lies there while the game goes on. */
  wires: WirePlace[]
  /** Their role card face up once the game is over (the reading validated for p. 12); `null` while it goes on, the card lying face down in front of them. */
  role: RoleFace | null
}

/** What the viewer holds, for a viewer who sits at the table. */
export type Me = {
  id: string
  /** Their role card, which they looked at when it was dealt (p. 8). */
  role: RoleFace
  /** What they were dealt this round, by kind: what a player remembers of the wires they looked at before they laid them face down (the reading validated for p. 9). */
  dealt: WireCounts
  /** What of it still lies face down in front of them, by kind: what they were dealt less their wires cut this round. Where each lies is known to nobody, the viewer included. */
  left: WireCounts
}

/** A wire cut, as everybody sees it (pp. 10-11): the round, who cut it (the holder of the wire cutters), whose wire it was, and the wire, face up. */
export type CutView = { round: number; by: string; from: string; wire: WireFace }

/**
 * What a viewer sees of the game's decision.
 * - `cut`: the holder of the wire cutters cuts a wire of one of `targets`, the other players with a face-down wire left, in seat order: public, since everybody sees the rows.
 * - `over`: the game is over: `winner` is the team that won and `how` how it ended (p. 12).
 */
export type PublicPhase = { kind: "cut"; targets: string[] } | { kind: "over"; winner: TeamKey; how: Ending }

/** The result of a player: the shared one, with the team they were on, for the board. */
export type TimeBombPlayerResult = PlayerResult & { team: TeamKey }

/** The results of a finished game: the shared ones, each player's with their team. */
export type TimeBombResults = Omit<Results, "players"> & { players: TimeBombPlayerResult[] }

export type PlayerView = {
  options: OptionValues
  /** `null` for a spectator, or a player who is not at the table. */
  me: Me | null
  /** In seat order. */
  players: PublicSeat[]
  /** Who holds the wire cutters: the player who cuts now, or who held them when the game ended. */
  holder: string
  /** The round going on, 1 to 4, or the one the game ended in. */
  round: number
  /** The wires cut in this round: a round ends after one for each player (p. 11). */
  cutThisRound: number
  /** The wires cut so far, oldest first, face up in the middle of the table (pp. 10-11). */
  cuts: CutView[]
  /** The defusing wires found so far: the Sherlock team wins when they are `inPlay.defusing` (p. 10). */
  defused: number
  /** The wire cards the table uses, by kind (p. 9): known to everybody. */
  inPlay: WireCounts
  /** What the list of the players shows for the whole table: the defusing wires found, out of those in play. Never a team: they are secret until the end. */
  sharedScores: SharedScore[]
  /** The role cards the table prepared, by team, the one set aside included (p. 8): known to everybody. */
  roleCards: Record<TeamKey, number>
  /** The role card set aside at 4 and 7 players: `role` is `null` while the game goes on (nobody looks at it) and its face once it is over. `null` at the other tables. */
  aside: { role: RoleFace | null } | null
  phase: PublicPhase
  results: TimeBombResults | null
}

/**
 * What happened, as plain data: the client turns it into sentences and animations. A private entry has a `masked` version that holds the fact and never what was seen.
 * - `role`: at setup `player` looked at their role card: only they read which one (p. 8).
 * - `round`: round `number` was dealt, `wires` face-down wire cards to each player; `holder` holds the wire cutters and cuts first (pp. 9, 11).
 * - `look`: `player` looked at the wires dealt to them, before laying them face down: only they read how many of each kind (p. 9).
 * - `cut`: `by` cut the wire in place `position` of the row of `from`: it is `wire`, face up in the middle of the table from now on, and `from` takes the wire cutters (pp. 10-11).
 * - `reveal`: the game is over and everything is turned face up: every player's role, the role card set aside (`null` at a table that sets none aside) and, by player, the places of their row, each
 *   wire still face down or `null` for a place whose wire was cut.
 * - `over`: the game is over: `winner` is the team that won, `how` how it ended, `winners` the players of that team.
 */
export type TimeBombEvent =
  | { kind: "role"; player: string; role?: RoleFace }
  | { kind: "round"; number: number; wires: number; holder: string }
  | { kind: "look"; player: string; dealt?: WireCounts }
  | { kind: "cut"; by: string; from: string; position: number; wire: WireFace }
  | { kind: "reveal"; roles: { player: string; role: RoleFace }[]; aside: RoleFace | null; wires: { player: string; places: (WireFace | null)[] }[] }
  | { kind: "over"; winner: TeamKey; how: Ending; winners: string[] }

export type TimeBombLogEntry = LogEntry<TimeBombEvent>

/** What a step gives back: the new state and what happened, for the platform to keep (the state keeps no log). */
export type TimeBombStep = Step<State, TimeBombEvent>
