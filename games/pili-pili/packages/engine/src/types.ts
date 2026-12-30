import type { CardFace, LogEntry, NextRoundAction, OptionValues, Results, Standing, Step, Submissions, Timer, RngPosition } from "@pbgo/engine-kit"
import type { CardKey } from "./catalogue"
import type { Direction, Mission, MissionKey } from "./missions"

/**
 * Pili Pili: the types the engine and the board share.
 *
 * A card is a number in the state: the opaque id it holds this round (`ids` of the engine-kit). What it is (its face) comes from the catalogue (`catalogue.ts`), never stored. Every deal gathers the 56 cards
 * and issues their ids anew, so an id seen in one round says nothing in the next.
 *
 * Hidden: the hands of the others (but where a mission shows them), the cards set aside, the order of the Mission pile, and what a player chose in a simultaneous step until it is resolved. Public: the
 * mission, the bets as they are made, the trick going on, the tricks won and the Pilis.
 */

/** A card a viewer sees: the id it holds now and its face (a key of the catalogue, `n-23` or `joker`). */
export type Face = CardFace<CardKey>

/** A card of the viewer's own hand: its face, or `null` while a mission hides it from them (Forehead, Three seconds, Blind). Its id is its place, which a player plays it by. */
export type HandCard = { id: number; type: CardKey | null }

/** A card played to a trick: who played it, the card (its id) and, for the Joker only, the value its player gave it (p. 5). */
export type Play = { seat: number; card: number; value?: number }

/** What a player chose in the Together mission (p. 16), until every player has: a card and, for the Joker, its value. */
export type Chosen = { card: number; value?: number }

/**
 * A round of the score sheet: its mission (an index of `MISSION_KEYS`, `null` with no mission), then by seat the bets, the tricks won and the Pilis the round gave (taken back with Bet kept, Pilis back, as
 * far as a total stays at 0 or above). The totals are worked out from it.
 */
export type Row = { mission: number | null; bets: number[]; tricks: number[]; pilis: number[] }

/**
 * Where a round stands.
 * - `bet`: the bets, one player after the other from the dealer (p. 4).
 * - `pass`: Pass one, two or three cards: every player chooses the cards they give (p. 14).
 * - `partner`: Partner: every player picks another player (p. 18).
 * - `play`: the tricks.
 * - `pick`: Swap: the winner of the trick picks the player they swap a card with (p. 19).
 * - `give`: Swap: the two players choose the card they give.
 * - `scored`: the round is scored: the break before the next one, or the end of the game.
 */
export type Stage = "bet" | "pass" | "partner" | "play" | "pick" | "give" | "scored"

/**
 * The state holds ids and numbers only. Every order comes from an array (`seats`, the hands, the piles, the tricks); the `Submissions` are lookups by player id, read in seat order.
 *
 * Each id of `ids` is in exactly one place: a hand, the cards set aside, the trick going on or a trick taken.
 */
export type State = {
  /** The options of the table, resolved: `missions` is `all`, `standard` or `none`. */
  options: OptionValues
  /** Player ids in seat order, clockwise: the player on the left of seat 3 is seat 4. */
  seats: string[]
  /** The Pilis that end this game, from the speed of the table (`goalFor`). Absent for a table set up with none: the rulebook's. */
  goal?: number
  /** `ids[card]` is the id the card at index `card` of the catalogue holds this round. */
  ids: number[]
  /** Saved position of the stream of the shuffles (cards, missions, first dealer). */
  rng: RngPosition
  /** Saved position of the stream of the card ids, a side stream. */
  idsRng: RngPosition
  /** The round going on, from 1, or the last one between two rounds and once the game is over. */
  round: number
  /** The seat that deals this round: it bets first and leads the first trick (pp. 4–5). */
  dealer: number
  /** The Mission pile, top first, as indexes of `MISSION_KEYS`: shuffled anew when it is empty (reading "The end of the Mission pile"). */
  missions: number[]
  /** The mission of the round, an index of `MISSION_KEYS`; `null` for a table with no mission. */
  mission: number | null
  stage: Stage
  /** The look of Three seconds and Blind: the hands are shown to their owners while it lasts (readings "Three seconds after the look", "Playing blind"). */
  look: boolean
  /** The clock of the deal, before the look: the hands stay hidden and nobody bets while the boards deal them (reading "The timers online"). Its end starts the look and `lookClock`. */
  dealClock?: Timer
  /** The clock of the look, when the time is known: its end hides the hands. With no clock the look ends with the first bet. */
  lookClock?: Timer
  /** The clock of the break between two rounds, from the action that ended a round to the deal of the next. */
  break?: Timer
  /** By seat: the cards in hand, sorted by number, the Joker last. */
  hands: number[][]
  /** The cards set aside, face down: One more card draws from them (p. 15). */
  deck: number[]
  /** By seat: the bets of the round, `null` until made. Public as they are made. */
  bets: (number | null)[]
  /** Pass one, two or three cards: the cards each player gives, until everybody has chosen. Empty in any other step. */
  passes: Submissions<number[]>
  /** Partner: the player each player picked. Kept to the end of the round, for the score. Empty in any other round. */
  partners: Submissions<string>
  /** Together: the card each player chose for the trick going on. Empty in any other round, and between two tricks. */
  together: Submissions<Chosen>
  /** The trick going on, in the order the cards were played. */
  trick: Play[]
  /** The tricks taken this round, in order: who won each is worked out from them. */
  taken: Play[][]
  /** Swap: the seat the winner of the last trick picked, while the two choose their cards; `null` otherwise. */
  swapWith: number | null
  /** Swap: the card each of the two gives, until both have chosen. Empty in any other step. */
  gives: Submissions<number>
  /** The score sheet: one row for each round scored. */
  sheet: Row[]
}

/**
 * What a player can do.
 * - `bet`: on their turn to bet, bet `amount` tricks.
 * - `pass`: Pass one, two or three cards: the `cards` (ids of their hand) they give. A player may choose again until everybody has.
 * - `partner`: Partner: the player (`target`, an id) they pick. A player may choose again until everybody has.
 * - `play`: on their turn, play the card `card` of their hand; `value` is the Joker's, from 0 to 56. In the Together mission every player chooses at once, and may choose again until everybody has.
 * - `swap`: Swap: the winner of the trick picks the player (`target`) they swap a card with.
 * - `give`: Swap: one of the two gives the card `card` of their hand. They may choose again until both have.
 * - `deal`: between two rounds, the next dealer deals, for a round that ended with no clock.
 * - `show`: the clock's, once the hands of Three seconds or Blind are dealt: the look starts; no player sends it.
 * - `hide`: the clock's, at the end of the look of Three seconds or Blind; no player sends it.
 * - `nextRound`: the clock's, at the end of the break between two rounds; no player sends it.
 */
export type Action =
  | { type: "bet"; playerId: string; amount: number }
  | { type: "pass"; playerId: string; cards: number[] }
  | { type: "partner"; playerId: string; target: string }
  | { type: "play"; playerId: string; card: number; value?: number }
  | { type: "swap"; playerId: string; target: string }
  | { type: "give"; playerId: string; card: number }
  | { type: "deal"; playerId: string }
  | { type: "show"; playerId: "system"; at: number }
  | { type: "hide"; playerId: "system"; at: number }
  | NextRoundAction

/** One action, by its type. */
export type ActionOf<T extends Action["type"]> = Extract<Action, { type: T }>

/** The type of the clock's action that starts the look of Three seconds and Blind, once the boards have dealt the hands. */
export const SHOW = "show"

/** The type of the clock's action that ends the look of Three seconds and Blind. */
export const HIDE = "hide"

/** How long the board takes to show what a round gave before the break is counted, in seconds: the last trick is taken, the Pilis go to the plates. */
export const COUNT_SECONDS = 3

/** The actions a client may send. */
export const CLIENT_ACTIONS = ["bet", "pass", "partner", "play", "swap", "give", "deal"] as const satisfies readonly Action["type"][]

/**
 * What the engine refuses with an `EngineError`, by code: the shared ones, which the platform words, and the game's own (the last four), listed in `ERROR_CODES` of the binding and worded in Sanity.
 */
export const PILI_PILI_ERROR_CODES = [
  "INVALID_PLAYERS", // the table is not 2 to 8 different players
  "GAME_OVER", // the game is over
  "NOT_YOUR_TURN", // a bet or a card out of turn, a swap by another player than the winner, a card given by a player who does not swap, a deal by another player than the next dealer
  "NOT_WAITING", // the game does not wait for this player (a takeover asked for somebody it does not wait for)
  "INVALID_ACTION", // malformed: no type, an unknown type, a missing or mistyped field
  "INVALID_PHASE", // an action of the game, but not one this step takes
  "UNKNOWN_PLAYER", // the player is not at the table
  "UNKNOWN_CARD", // the card is not in the player's hand
  "INVALID_NUMBER", // a bet out of 0 to the tricks of the round, a Joker's value out of 0 to 56
  "INVALID_CHOICE", // cards to pass that are not as many different cards of the hand as the mission says
  "INVALID_TARGET", // a partner or a player to swap with who is not another player of the table
  "BET_TOTAL", // the last bet would make the total of the bets equal to the tricks of the round (p. 4)
  "BET_FORBIDDEN", // a bet the mission forbids: No bet of 1, No bet of 0 (p. 14)
  "BET_COPY", // No copy: the same bet as the player just before (p. 18)
  "HIGHEST_OR_LOWEST", // Highest or lowest: a numbered card that is neither the highest nor the lowest of the hand (p. 19)
] as const
export type PiliPiliErrorCode = (typeof PILI_PILI_ERROR_CODES)[number]

/** A card played to a trick, as everybody sees it: who played it, the card, and the Joker's value. */
export type PublicPlay = { playerId: string; card: Face; value?: number }

/** A player at the table, as the viewer sees them. */
export type PublicSeat = {
  id: string
  /** How many cards they hold. */
  cards: number
  /** Their bet this round, once made (public as it is made, p. 4); `null` before. */
  bet: number | null
  /** The tricks they have won this round. */
  tricks: number
  /** Their Pilis, the running total. */
  pilis: number
  /** Their hand when the viewer may see it (Forehead while the bets are made, Cards face up once they are in); `null` otherwise, and always for the viewer's own seat (`me.hand`). */
  hand: Face[] | null
  /** Partner: the player they picked, once every player has picked; `null` before and in every other round. */
  partner: string | null
  /** In a step where several players choose at once (Pass, Partner, Together, the cards of Swap): whether they have chosen. Never what. */
  ready: boolean
}

/** What the viewer holds and has chosen, for a viewer who sits at the table. */
export type Me = {
  id: string
  /** Their hand, sorted by number, the Joker last: each card with its face, or `null` while a mission hides it from them. */
  hand: HandCard[]
  /** The ids of the cards they may play now: none unless it is their turn to play, or they choose a card of Together. */
  playable: number[]
  /** The bets they may make now: none unless it is their turn to bet. */
  bets: number[]
  /** Pass: the cards they chose to give, while the others choose. */
  passing: number[] | null
  /** Partner: the player they picked, while the others pick. */
  partner: string | null
  /** Together: the card they chose for the trick, while the others choose. */
  chosen: Chosen | null
  /** Swap: the card they chose to give, while the other chooses. */
  giving: number | null
}

/** The mission of the round, as everybody sees it: its key and its card. */
export type MissionView = { key: MissionKey } & Mission

/**
 * What a viewer sees of the step the game is on.
 * - `bet`: `player` bets; `allowed` is what they may bet.
 * - `pass`: every player who has not chosen gives `count` cards to the next player in `direction`.
 * - `partner`: every player who has not picked picks another player.
 * - `play`: `player` plays a card; `null` in the Together mission, where everybody who has not chosen does.
 * - `pick`: `player`, who won the trick, picks the player to swap a card with.
 * - `give`: `players`, the winner and the player picked, each choose the card they give.
 * - `between`: the round is scored; `dealer` deals the next one, by the clock when `clock`.
 * - `over`: the game is over.
 */
export type PublicPhase =
  | { kind: "bet"; player: string; allowed: number[] }
  | { kind: "pass"; count: number; direction: Direction }
  | { kind: "partner" }
  | { kind: "play"; player: string | null }
  | { kind: "pick"; player: string }
  | { kind: "give"; players: string[] }
  | { kind: "between"; dealer: string; clock: boolean }
  | { kind: "over" }

/** A round of the score sheet, as everybody sees it: the mission, then by seat the bets, the tricks won, the Pilis of the round and the running totals. */
export type SheetRow = { round: number; mission: MissionKey | null; bets: number[]; tricks: number[]; pilis: number[]; totals: number[] }

export type PlayerView = {
  options: OptionValues
  /** `null` for a spectator, or a player who is not at the table. */
  me: Me | null
  /** In seat order. */
  players: PublicSeat[]
  /** The Pilis of each seat, in seat order, the same for every viewer: the fewer the better. */
  standings: Standing[]
  /** The Pilis that end the game: 6, fewer at a fast table. */
  target: number
  /** The round going on, or the last one between two rounds and once the game is over. */
  round: number
  /** The mission of the round, `null` for a table with no mission. */
  mission: MissionView | null
  /** The cards dealt to each player this round. */
  cards: number
  /** The tricks played this round: the cards dealt, one more with One more card. */
  tricks: number
  /** Who deals this round: they bet first and lead the first trick. */
  dealer: string
  /** Who leads the trick going on, or the next one. */
  leader: string
  /**
   * The look of Three seconds or Blind, with its length: `shown` once the hands are dealt and may be looked at, and the platform says how long is left (`deadlineInMs`); not `shown` while they are being dealt, when nobody sees a hand or bets.
   * `null` otherwise.
   */
  look: { seconds: number | null; shown: boolean } | null
  /** The trick going on, in the order played. */
  trick: PublicPlay[]
  /** The last trick taken, while it lies in the middle: until the first card of the next trick, and between two rounds. */
  lastTrick: { plays: PublicPlay[]; winner: string } | null
  /** The score sheet, one row for each round scored. */
  sheet: SheetRow[]
  phase: PublicPhase
  results: Results | null
}

/**
 * What happened, as plain data: the client turns it into sentences and animations. A private entry has a `masked` version that holds the fact and never the secret.
 * - `round`: a round was dealt by `dealer`, with `mission` (`null`: none) and `cards` to each player.
 * - `hidden`: the look of Three seconds or Blind is over: the hands are hidden.
 * - `bet`: `by` bet `amount`.
 * - `passed`: `by` gave `count` cards to `to`; only the two read which (`cards`).
 * - `drawn`: One more card: `by` drew a card; only they read which.
 * - `chose`: `by` chose in a simultaneous step (Pass, Partner, Together, Swap).
 * - `partners`: every player picked a partner: `partners` by seat.
 * - `play`: `by` played `card`, the Joker with its `value`.
 * - `trick`: the trick was won by `winner` with `card`; `hot` when it holds a hot number.
 * - `swap`: `by` picked `with` to swap a card.
 * - `swapped`: the two swapped a card; only they read which.
 * - `scored`: the round was scored: by seat the bets, the tricks and the Pilis it gave.
 * - `over`: the game is over, `winners` won it.
 */
export type PiliPiliEvent =
  | { kind: "round"; number: number; dealer: string; mission: MissionKey | null; cards: number }
  | { kind: "hidden" }
  | { kind: "bet"; by: string; amount: number }
  | { kind: "passed"; by: string; to: string; count: number; cards?: CardKey[] }
  | { kind: "drawn"; by: string; card?: CardKey }
  | { kind: "chose"; by: string }
  | { kind: "partners"; partners: string[] }
  | { kind: "play"; by: string; card: Face; value?: number }
  | { kind: "trick"; winner: string; card: Face; hot?: boolean }
  | { kind: "swap"; by: string; with: string }
  | { kind: "swapped"; players: string[]; cards?: CardKey[] }
  | { kind: "scored"; round: number; mission: MissionKey | null; bets: number[]; tricks: number[]; pilis: number[] }
  | { kind: "over"; winners: string[] }

export type PiliPiliLogEntry = LogEntry<PiliPiliEvent>

/** What a step gives back: the new state and what happened. */
export type PiliPiliStep = Step<State, PiliPiliEvent>
