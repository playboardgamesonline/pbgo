import type { CardFace, LogEntry, NextRoundAction, OptionValues, Results, Standing, Step, Submissions, Timer } from "@pbgo/engine-kit"
import type { CardKey, Suit, TaskKey, Token } from "./catalogue"

/**
 * The Crew: The Quest for Planet Nine, the types the engine and the board share.
 *
 * A playing card is a number in the state: the opaque id it holds in this attempt (`ids` of the kit); what it is comes from the catalogue (`catalogue.ts`). Every attempt deals the 40 cards again with new
 * ids, so an id seen in one attempt says nothing in the next.
 *
 * A crew member is a number: the seat of a player, and at two players 2 for JARVIS, the third member the commander plays (pp. 19–20). The crew plays in the order of `order`, clockwise.
 *
 * Hidden: the hands (a card given with the distress signal or drawn in mission 12 is seen by the two players involved), JARVIS's face-down cards, the task cards of the commander's decision until the pick
 * and those of the distribution not turned up yet. Everything else is public (see "Who sees what" in the game's notes).
 */

/** A card a viewer sees: the id it holds in this attempt and its face (a key of `CATALOGUE`, e.g. "pink-7" or "rocket-4"). */
export type Face = CardFace<CardKey>

/** The side of the distress signal's pass: left is the next member in the clockwise order, right the previous one (open point "passing a card"). */
export const SIDES = ["left", "right"] as const
export type Side = (typeof SIDES)[number]

/** Where the radio communication token goes on a card (p. 6): on top of the highest card of its color, in the middle of the only one, at the bottom of the lowest. */
export type Place = "top" | "middle" | "bottom"

/** Where the commander seats JARVIS at two players (open point "where it sits"): right after the commander, or after the other player. */
export const JARVIS_SEATS = ["commander", "player"] as const
export type JarvisSeat = (typeof JARVIS_SEATS)[number]

/**
 * Where an attempt is. The opening, in this order and each step only in the missions that have it: JARVIS seated, a token moved, the tasks given out (taken in turn, the commander's decision, the
 * commander's distribution, or the round of answers before the commander's pick of missions 5, 33 and 41), mission 11's member with no radio, the handover at five players, the distress signal, its pass,
 * mission 50's roles; then the tricks, until the attempt is won or lost.
 */
export type Phase = "seat" | "tokens" | "take" | "decision" | "distribution" | "question" | "silence" | "handover" | "distress" | "give" | "roles" | "tricks"

/** The decisions the crew takes together (open point "how a joint decision is taken"). */
export type Decision = "handover" | "distress" | "roles"

/** A card played to a trick: who played it (a member) and the card (its id). */
export type Play = { member: number; card: number }

/** A task card laid on the table (pp. 8, 15): the playing card it asks for, its token, and the member who took it (`null` until then). */
export type Task = { card: TaskKey; token: Token | null; owner: number | null }

/** A radio communication (pp. 6–7): the card laid and where the token went on it (`null` in a dead zone, where the token lies red beside the card, p. 17). */
export type Radio = { card: number; place: Place | null }

/** JARVIS, at two players (pp. 19–20): seven columns, a face-up card on a face-down one; a column's card is `null` once played, and a face-down card goes face up once the trick is complete. */
export type Jarvis = { up: (number | null)[]; down: (number | null)[] }

/** What a crew member proposes (open point "how a joint decision is taken"): the side of the distress pass, a task handed over to a member, mission 50's two roles. */
export type Choice = { side: Side } | { task: number; to: number } | { first: number; last: number }

/** A proposal on the table: the seat that made it and the choice. */
export type Proposal = { by: number; choice: Choice }

/**
 * The state holds ids and numbers only, and keys of the catalogue for the task cards and the tokens. Every order comes from an array (`seats`, `order`, the hands, the tasks, the tricks), never from
 * the keys of an object: the state is stored as `jsonb`, which does not keep them; `gifts` is a lookup by player id, read in seat order.
 *
 * Each id of `ids` is in one place: a hand, JARVIS's rows, the trick going on or a trick won.
 */
export type State = {
  /** The options of the table, resolved: `mission`. */
  options: OptionValues
  /** Player ids in seat order, clockwise. */
  seats: string[]
  /** `ids[card]` is the id the card at index `card` of the catalogue holds in this attempt. */
  ids: number[]
  /** Saved position of the stream of the shuffles, of the card dealt at random at three players and of mission 12's draws. */
  rng: number
  /** Saved position of the stream of the card ids, a side stream: drawing from it never moves the shuffles. */
  idsRng: number
  /** The attempt going on, from 1 (the number entered in the logbook, p. 10). */
  attempt: number
  /** The distress signal token on its active side: it was sent in this mission (p. 13). */
  distress: boolean
  /** The clock of the break after a lost attempt: nobody is waited for while it runs. Absent for an attempt lost with no clock (its commander deals the next one). */
  break?: Timer
  phase: Phase
  /** The member who holds the rocket 4 (p. 8): always a player. */
  commander: number
  /** The crew in clockwise order: the members, JARVIS where the commander seated it. */
  order: number[]
  /** By seat: the cards in hand, in the order they came. */
  hands: number[][]
  /** At two players, JARVIS's rows; `null` at every other table. */
  jarvis: Jarvis | null
  /** The task cards of the attempt, in the order they were laid (the tokens on the first ones). */
  tasks: Task[]
  /** By member: the answer to the commander's question going on (yes, or well in mission 5), `null` until given. */
  answers: (boolean | null)[]
  /**
   * The members the special rules name, for this attempt: in missions 5, 33 and 41 the member the commander picked; in 11 the member with no radio; in 46 the member on the left of the holder of the pink
   * 9; in 50 the member of the first four tricks, then the member of the last one. Empty in the other missions and until named.
   */
  named: number[]
  /** The side of this attempt's pass, once the crew agreed on one; `null` with no pass. */
  side: Side | null
  /** The cards given in the distress pass, by player id: `null` until given. */
  gifts: Submissions<number>
  /** The choice proposed to the crew in a joint decision, `null` while there is none. */
  proposal: Proposal | null
  /** The seats that accepted the proposal (its author apart). */
  accepted: number[]
  /** The seats that said they have nothing more: in the window before a trick, or in a joint decision with no proposal. */
  passed: number[]
  /** By seat: the radio communication of this attempt, `null` until made. */
  radio: (Radio | null)[]
  /** The trick going on, in the order played; empty between two tricks. */
  trick: Play[]
  /** The tricks won in this attempt, in the order won, each as it was played. */
  tricks: Play[][]
}

/**
 * What a player can do.
 * - `seatJarvis`: at two players, the commander seats JARVIS after themselves or after the other player.
 * - `moveToken`: in mission 23 the commander swaps the tokens of the task cards `from` and `to`; in mission 40 moves the token of `from` onto `to`, which has none (places in `tasks`).
 * - `take`: the member whose turn it is takes the task card `task` (its place in `tasks`); the commander takes JARVIS's.
 * - `answer`: the member asked answers the commander, yes or no (well or ill in mission 5); the commander answers for JARVIS.
 * - `pick`: the commander picks `member`: who takes every task of the decision, who gets the card of the distribution, the member of missions 5, 33 and 41, mission 11's member with no radio.
 * - `propose`: a player proposes a choice to the crew: `side` (the distress pass), `task` and `to` (the handover), `first` and `last` (mission 50's roles).
 * - `accept`, `refuse`: a player answers the proposal on the table.
 * - `skip`: a player has nothing more to do: in the window before a trick, in a joint decision with no proposal; the commander keeps the tokens as laid.
 * - `give`: in the distress pass, a player gives the card `card` of their hand, never a rocket.
 * - `communicate`: before a trick, a player lays the card `card` of their hand with the radio token.
 * - `play`: the player whose turn it is plays the card `card`, of their hand or, for the commander on JARVIS's turn, a face-up card of JARVIS.
 * - `deal`: after an attempt lost with no clock, its commander deals the next one.
 * - `nextRound`: the clock's, at the end of the break after a lost attempt (`NextRoundAction` of the kit); no player sends it.
 */
export type Action =
  | { type: "seatJarvis"; playerId: string; after: JarvisSeat }
  | { type: "moveToken"; playerId: string; from: number; to: number }
  | { type: "take"; playerId: string; task: number }
  | { type: "answer"; playerId: string; yes: boolean }
  | { type: "pick"; playerId: string; member: number }
  | { type: "propose"; playerId: string; side?: Side; task?: number; to?: number; first?: number; last?: number }
  | { type: "accept"; playerId: string }
  | { type: "refuse"; playerId: string }
  | { type: "skip"; playerId: string }
  | { type: "give"; playerId: string; card: number }
  | { type: "communicate"; playerId: string; card: number }
  | { type: "play"; playerId: string; card: number }
  | { type: "deal"; playerId: string }
  | NextRoundAction

/** One action, by its type: `ActionOf<"play">`. */
export type ActionOf<T extends Action["type"]> = Extract<Action, { type: T }>

/** The actions a client may send. */
export const CLIENT_ACTIONS = [
  "seatJarvis",
  "moveToken",
  "take",
  "answer",
  "pick",
  "propose",
  "accept",
  "refuse",
  "skip",
  "give",
  "communicate",
  "play",
  "deal",
] as const satisfies readonly Action["type"][]

/** How long the board takes to show the trick that lost an attempt before the break is counted, in seconds. */
export const COUNT_SECONDS = 3

/**
 * What the engine refuses with an `EngineError`, by code. The game's own codes are listed in `ERROR_CODES` of the binding and worded in its Sanity; the platform words the shared ones.
 */
export const CREW_ERROR_CODES = [
  "INVALID_PLAYERS", // the table is not 2 to 5 different players
  "GAME_OVER", // the mission is completed
  "NOT_YOUR_TURN", // another player's move, or a lead played while the window before the trick still waits for others
  "NOT_WAITING", // the game does not wait for this player (a takeover asked for somebody it does not wait for)
  "INVALID_ACTION", // malformed: no type, an unknown type, a missing or mistyped field
  "INVALID_PHASE", // an action of the game, but not one this step takes
  "UNKNOWN_PLAYER", // the player is not at the table
  "UNKNOWN_CARD", // the card is not in the player's hand (or among JARVIS's face-up cards)
  "INVALID_TARGET", // a member who cannot be picked there: the commander themselves, the owner of the task handed over, the same member for both roles
  "INVALID_CHOICE", // a task, a token, a member, a side or a seat for JARVIS that is not one of the choices
  "MUST_FOLLOW_SUIT", // a card of another suit while the hand (or JARVIS's face-up cards) holds the suit led (pp. 3–4)
  "CANNOT_COMMUNICATE", // a rocket, or a card that is not the highest, the only or the lowest of its color in the hand (p. 6)
  "RADIO_USED", // the player has communicated in this attempt already (p. 5)
  "RADIO_DISRUPTED", // the disruption of the mission allows no communication before this trick (p. 17)
  "RADIO_SILENCED", // in mission 11, the member the commander named does not communicate
  "UNEVEN_DISTRIBUTION", // the commander's distribution could no longer end even (p. 18)
  "ROCKET_NOT_PASSED", // a rocket given in the distress pass (p. 13)
] as const
export type CrewErrorCode = (typeof CREW_ERROR_CODES)[number]

/** Why an attempt was lost: a task won by another member (p. 10), a token's order broken (p. 14), or the special rule of the mission broken, or a task or a goal still open after the last trick. */
export type LossReason = "task" | "order" | "omega" | "nine" | "rockets" | "balance" | "commander" | "named" | "pink" | "roles" | "open"

/** How an attempt ended: won, or lost with its reason and the trick that lost it. */
export type Outcome = { kind: "won"; trick: number } | { kind: "lost"; reason: LossReason; trick: number }

/** A card played to a trick, as everybody sees it. */
export type PublicPlay = { member: number; card: Face }

/** A crew member, as everybody sees them. */
export type MemberView = {
  member: number
  /** The player, `null` for JARVIS. */
  playerId: string | null
  /** The cards they hold: in hand, or in JARVIS's rows. */
  cards: number
  /** The tricks they have won in this attempt. */
  tricks: number
  /** Their radio communication: `null` while the token is unused (green, beside the player) and for JARVIS, who has none; `card` is `null` once the card is played and the token red. */
  radio: { card: Face | null; place: Place | null; red: boolean } | null
  /** JARVIS's seven columns: the face-up card of each (`null` when the column is empty) and whether a face-down card lies under it. `null` for a player. */
  rows: { up: (Face | null)[]; down: boolean[] } | null
}

/** A task card, as everybody sees it: `card` is `null` while it lies face down (the commander's decision, the cards of the distribution not turned up yet). */
export type TaskView = { card: TaskKey | null; token: Token | null; owner: number | null; done: boolean }

/** A proposal on the table, as everybody sees it. */
export type ProposalView = { by: string; choice: Choice }

/**
 * What the attempt waits for, as everybody sees it.
 * - `seat`: the commander seats JARVIS.
 * - `tokens`: the commander may swap two tokens (mission 23) or shift one (mission 40).
 * - `take`: `member` takes a task card.
 * - `answer`: `member` answers the commander's question (`about`; for the distribution, about the task card `task`).
 * - `pick`: the commander picks a member (`about`; `task` for the distribution); `allowed` lists who may be picked.
 * - `decide`: the crew decides together (`about`): a proposal on the table and who accepted it, or none yet and who has passed.
 * - `give`: the distress pass to `side`; `given` names the players who have given.
 * - `window`: before trick `trick`, the players who may still communicate say whether they do: `pending` names who the window waits for.
 * - `play`: `member` plays to trick `trick`, the suit led being `led` (`null` before the lead).
 * - `lost`: the attempt is lost; the clock deals the next one, or `dealer` does when there is no clock.
 * - `won`: the mission is completed.
 */
export type PhaseView =
  | { kind: "seat" }
  | { kind: "tokens"; move: "swap" | "shift" }
  | { kind: "take"; member: number }
  | { kind: "answer"; member: number; about: "decision" | "distribution" | "question"; task: number | null }
  | { kind: "pick"; about: "decision" | "distribution" | "question" | "silence"; task: number | null; allowed: number[] }
  | { kind: "decide"; about: Decision; proposal: ProposalView | null; accepted: string[]; passed: string[] }
  | { kind: "give"; side: Side; given: string[] }
  | { kind: "window"; trick: number; pending: string[] }
  | { kind: "play"; trick: number; member: number; led: Suit | null }
  | { kind: "lost"; reason: LossReason; trick: number; clock: boolean; dealer: string }
  | { kind: "won" }

/** What the viewer holds and may do, for a viewer who sits at the table. */
export type Me = {
  playerId: string
  member: number
  /** Their hand, face up to them, in the order it came. */
  hand: Face[]
  /** The ids of the cards they may play now: of their hand on their turn, of JARVIS's face-up cards when they play for it; none otherwise. */
  playable: number[]
  /** The cards they may communicate now, with the place the token would take (`null` in a dead zone); none when they may not communicate. */
  communicable: { card: number; place: Place | null }[]
  /** The card of their hand they gave in the distress signal's pass going on, `null` until given: it leaves the hand once every player has given. */
  gift: number | null
}

export type PlayerView = {
  options: OptionValues
  /** The mission played (`missionOf` gives its tasks, its tokens and its special rules). */
  mission: number
  /** The attempt going on. */
  attempt: number
  /** The distress signal token on its active side. */
  distress: boolean
  /** The side of this attempt's pass, once agreed; `null` with no pass. */
  side: Side | null
  /** The commander of the attempt, a member. */
  commander: number
  /** The tricks of an attempt: 13 at two and three players, 10 at four, 8 at five. */
  tricksPerAttempt: number
  /** `null` for a spectator, or a player who is not at the table. */
  me: Me | null
  /** By member: the players in seat order, then JARVIS at two players. */
  members: MemberView[]
  /** The crew in clockwise order (members). */
  order: number[]
  /** The task cards, in the order they were laid. */
  tasks: TaskView[]
  /** By member, the answers of the round going on. */
  answers: (boolean | null)[]
  /** The members the special rules name (see `State.named`). */
  named: number[]
  phase: PhaseView
  /** The trick going on, in the order played. */
  trick: PublicPlay[]
  /** The last trick won, which every member may look at until the next one is won (open point "which won trick"). */
  lastTrick: { plays: PublicPlay[]; winner: number } | null
  /** How the attempt ended, once it has. */
  outcome: Outcome | null
  /** The score so far, the attempts and the distress signal, one for each seat in seat order and the same for every viewer: the points of the list of the players in the HUD. */
  standings: Standing[]
  results: Results | null
}

/**
 * What happened, as plain data (members as numbers, faces as keys): the client turns it into sentences and animations. A private entry has a `masked` version that holds the fact and never the card.
 * - `attempt`: attempt `number` was dealt; `commander` holds the rocket 4; `extra` got the 40th card at three players; `tasks` are the task cards laid, in their order, `null` for one laid face down (the
 *   commander's decision and distribution), which `turnUp` or `assign` names once it is turned up.
 * - `seat`: the commander seated JARVIS.
 * - `tokens`: the commander swapped (`swap`) or shifted (`shift`) the token of task `from` with or onto task `to`, or kept them (`keep`).
 * - `take`: `member` took task `task`.
 * - `answer`: `member` answered `yes` (or no).
 * - `turnUp`: the commander's distribution turned task `task` up.
 * - `assign`: the commander gave `tasks` to `member` (the decision: all of them, turned up; the distribution: one), `cards` the task cards they are.
 * - `named`: the commander named `member` (`for`: the rule of missions 5, 33 and 41, or `silence` in mission 11).
 * - `proposal`, `accepted`, `refused`: a joint decision (`about`) goes on; `decided`: the crew agreed on `choice`; `passed`: nothing was decided.
 * - `handover`: task `task` went from `from` to `to`.
 * - `distress`: the distress signal was sent (`sent`), or the pass agreed again, to `side`.
 * - `give`: `from` gave `card` to `to`; the other players read it without the card.
 * - `pinkNine`: `holder` holds the pink 9, so `member` must win every trick with a pink card.
 * - `communicate`: `member` laid `card` with the token at `place` (`null` in a dead zone).
 * - `play`: `member` played `card`.
 * - `trick`: trick `number` was won by `winner` with `card`.
 * - `turned`: JARVIS's face-down cards under the cards played went face up.
 * - `fulfilled`: `member` fulfilled the tasks `tasks`.
 * - `draw`: in mission 12, `to` drew `card` from `from`; the other players read it without the card.
 * - `lost`: the attempt was lost (`reason`) at trick `trick`; `won`: the mission is completed, in `attempts` attempts, with the distress signal or not.
 */
export type CrewEvent =
  | { kind: "attempt"; number: number; commander: number; extra: number | null; tasks: (TaskKey | null)[] }
  | { kind: "seat"; after: JarvisSeat }
  | { kind: "tokens"; move: "swap" | "shift" | "keep"; from?: number; to?: number }
  | { kind: "take"; member: number; task: number }
  | { kind: "answer"; member: number; yes: boolean }
  | { kind: "turnUp"; task: number; card: TaskKey }
  | { kind: "assign"; member: number; tasks: number[]; cards: TaskKey[] }
  | { kind: "named"; member: number; for: "no-trick" | "one-trick" | "first-and-last" | "silence" }
  | { kind: "proposal"; about: Decision; by: number; choice: Choice }
  | { kind: "accepted"; about: Decision; by: number }
  | { kind: "refused"; about: Decision; by: number }
  | { kind: "decided"; about: Decision; choice: Choice }
  | { kind: "passed"; about: Decision }
  | { kind: "handover"; task: number; from: number; to: number }
  | { kind: "distress"; side: Side; sent: boolean }
  | { kind: "give"; from: number; to: number; card?: Face }
  | { kind: "pinkNine"; holder: number; member: number }
  | { kind: "communicate"; member: number; card: Face; place: Place | null }
  | { kind: "play"; member: number; card: Face }
  | { kind: "trick"; number: number; winner: number; card: Face }
  | { kind: "turned"; cards: Face[] }
  | { kind: "fulfilled"; member: number; tasks: number[] }
  | { kind: "draw"; from: number; to: number; card?: Face }
  | { kind: "lost"; reason: LossReason; trick: number }
  | { kind: "won"; attempts: number; distress: boolean }

export type CrewLogEntry = LogEntry<CrewEvent>

/** What a step gives back: the new state and what happened, for the platform to keep (the state keeps no log). */
export type CrewStep = Step<State, CrewEvent>
