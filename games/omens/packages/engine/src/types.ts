import type { CardFace, LogEntry, OptionValues, Results, RngPosition, SharedScore, Step, Submissions, Timer } from "@pbgo/engine-kit"
import { SHARED_ERROR_CODES } from "@pbgo/engine-kit"
import type { CardKey } from "./catalogue"

/**
 * Présages (Omens): the types the engine and the board share.
 *
 * A round is a succession of bouts. In a bout every player ends up with one card in front of them; the highest is discarded, with those the effects discard, and the others go back to the hand of the player
 * they lie in front of. A player with one card left (or none) at the end of a bout wins the round for their team, and the first team with two rounds wins.
 *
 * Hidden: the hands, and the card two players show or exchange. Public: the cards in play, the discard pile, the number of cards of each hand and the teams.
 */

/** A card a viewer sees: the id it holds this round and its face. */
export type Face = CardFace<CardKey>

/** A card in play: `seat` is the player it lies in front of, who takes it back or loses it, whoever played it. */
export type InPlay = { seat: number; card: number }

export type Side = "lower" | "higher"

/** Which way the Secret goes: the player who resolves it shows a card (`show`), or is shown one (`ask`). */
export type SecretWay = "show" | "ask"

/**
 * What the game waits for.
 * - `play`: `seat` plays a card, in front of `front` (themselves, or the player who played the Dream in front of them); after Wrath, any card but `not`, the one that came back.
 * - `law`: `seat` says whether the cards that follow must be lower or higher than 15.
 * - `jealousy`: `seat` picks the card in play they exchange Jealousy with.
 * - `wrath`: `seat` picks the card in play that goes back to the hand of another player.
 * - `betrayal`: `seat` picks the card in play they take; `betrayal-give`: then the card of their hand they put in its place, in front of `target`, not the one they `took`.
 * - `secret`: `seat` picks a player, and who shows; `secret-show`: `seat` picks the card they show to `to`.
 * - `absolute`: `seat` picks a player; `exchange`: both choose the card they give (`gives`).
 * - `luck`: the bout is over and Luck was discarded: `seat` discards a card of their hand.
 * - `scored`: the round is over: the break before the next one, or the end of the game.
 */
export type Stage =
  | { kind: "play"; seat: number; front: number; not?: number }
  | { kind: "law"; seat: number }
  | { kind: "jealousy"; seat: number }
  | { kind: "wrath"; seat: number }
  | { kind: "betrayal"; seat: number }
  | { kind: "betrayal-give"; seat: number; target: number; took: number }
  | { kind: "secret"; seat: number }
  | { kind: "secret-show"; seat: number; to: number }
  | { kind: "absolute"; seat: number }
  | { kind: "exchange"; seat: number; with: number; gives: Submissions<number> }
  | { kind: "luck"; seat: number }
  | { kind: "scored" }

/** A round that is over: the team that won it and the seat that won it for them. */
export type RoundRow = { team: number; seat: number }

/** The state holds ids and numbers only. Each id of `ids` that is in the game is in exactly one place: a hand, the table or the discard pile; the cards left over by the deal are in `rest`. */
export type State = {
  options: OptionValues
  /** The rounds a team has to win, from the speed of the table (`goalFor`). Absent for a table set up with none: the rulebook's. */
  goal?: number
  /** Player ids in seat order, clockwise: the player on the left of seat 3 is seat 4. */
  seats: string[]
  /** The team of each seat, from 0. At five players team 1 is the team of three. */
  teams: number[]
  /** The indexes of the cards of this game: the Absolutes that nobody was dealt at the start stay in the box. */
  cards: number[]
  /** `ids[card]` is the id the card at index `card` of the catalogue holds this round. */
  ids: number[]
  /** Saved position of the stream of the shuffles. */
  rng: RngPosition
  /** Saved position of the stream of the card ids, a side stream. */
  idsRng: RngPosition
  round: number
  /** The bout of the round, from 1. */
  bout: number
  /** The seat that starts the bout. */
  starter: number
  stage: Stage
  /** By seat, sorted by value. */
  hands: number[][]
  /** The cards in play, in the order they were played. A card exchanged with Jealousy or Betrayal takes the place of the other. */
  table: InPlay[]
  /** The side the Law asks for, while the Law is in play. */
  law: Side | null
  /** The cards discarded this round, the last one last. */
  discard: number[]
  /** The cards nobody was dealt, face down. */
  rest: number[]
  /** The winner of the last bout, and who starts the next one when Pride says so. */
  next: { winner: number; starter: number } | null
  /** By seat: the bouts won over the whole game. */
  bouts: number[]
  /** By seat: the cards that left the player's hand for the discard pile over the whole game. */
  shed: number[]
  sheet: RoundRow[]
  /** The clock of the break between two rounds. */
  break?: Timer
}

/**
 * What a player can do.
 * - `play`: the card `card` of their hand; the Dream may be played in front of `front`, another player who has not played.
 * - `law`: `side`, lower or higher.
 * - `take`: Jealousy, Wrath and Betrayal: the card in play in front of `target`.
 * - `secret`: with `target`, `way` says who shows.
 * - `absolute`: the player to exchange with.
 * - `choose`: a card of their hand: the one shown, given or discarded.
 * - `deal`: between two rounds with no clock, the player who won the round deals.
 */
export type Action = { at?: number } & (
  | { type: "play"; playerId: string; card: number; front?: string }
  | { type: "law"; playerId: string; side: Side }
  | { type: "take"; playerId: string; target: string }
  | { type: "secret"; playerId: string; target: string; way: SecretWay }
  | { type: "absolute"; playerId: string; target: string }
  | { type: "choose"; playerId: string; card: number }
  | { type: "deal"; playerId: string }
)

export const CLIENT_ACTIONS: readonly Action["type"][] = ["play", "law", "take", "secret", "absolute", "choose", "deal"]

/** The codes of the refusals that only this game has. */
export const OWN_ERROR_CODES = ["LAW_LOWER", "LAW_HIGHER", "FEAR_STAYS", "ANOTHER_CARD"] as const
export const OMENS_ERROR_CODES = [...SHARED_ERROR_CODES, ...OWN_ERROR_CODES] as const

/** How long the board takes to show the end of a round before the time to read it, in seconds. */
export const COUNT_SECONDS = 6

export type PublicSeat = {
  id: string
  /** The team, from 0. */
  team: number
  /** The cards in hand. */
  cards: number
  /** The card in front of them, `null` while there is none. */
  front: Face | null
  /** In an exchange: whether they have chosen the card they give. Never which. */
  ready: boolean
}

export type Me = {
  id: string
  team: number
  /** Their hand, sorted by value. */
  hand: Face[]
  /** The ids of the cards of their hand they may choose now: to play, show, give or discard. */
  playable: number[]
  /** The players they may pick now: in front of whom the Dream may be played, whose card may be taken, who may be asked. */
  targets: string[]
  /** An exchange: the card they chose to give, while the other chooses. */
  giving: number | null
}

/** What everybody sees of the step the game is on. */
export type PublicPhase =
  | { kind: "play"; player: string; front: string }
  | { kind: "law" | "jealousy" | "wrath" | "betrayal" | "secret" | "absolute" | "luck"; player: string }
  | { kind: "betrayal-give"; player: string; target: string }
  | { kind: "secret-show"; player: string; to: string }
  | { kind: "exchange"; players: string[] }
  | { kind: "between"; dealer: string; clock: boolean }
  | { kind: "over" }

export type PlayerView = {
  options: OptionValues
  /** `null` for a spectator, or a player who is not at the table. */
  me: Me | null
  players: PublicSeat[]
  /** The rounds won by each team, in the order of the teams: a player has no score of their own. */
  sharedScores: SharedScore[]
  /** The players of each team, in seat order. */
  teams: string[][]
  round: number
  /** The rounds a team has to win. */
  goal: number
  bout: number
  /** Who starts the bout. */
  starter: string
  /** The cards in play, in the order they were played. */
  table: { player: string; card: Face }[]
  law: Side | null
  /** The cards discarded this round, the last one last. */
  discard: Face[]
  sheet: { round: number; team: number; player: string }[]
  phase: PublicPhase
  results: Results | null
}

/** Why a card leaves at the end of a bout: it wins it, or the effects of these cards discard it. */
export type Fate = { player: string; card: CardKey; wins: boolean; by: CardKey[] }

/**
 * What happened, as plain data. A private entry has a `masked` version that holds the fact and never the secret.
 * - `teams`: the Absolute of each seat at the start, and the teams it made.
 * - `round`: a round was dealt; `starter` starts it.
 * - `play`: `by` played `card` in front of `front`.
 * - `idle`: the effect of `card` cannot be applied, or was not wanted.
 * - `law`, `jealousy`, `wrath`, `betrayal`, `placed`: the effects that everybody sees.
 * - `asked`, `showed`: the Secret; only the two read the card.
 * - `exchange`, `exchanged`: the Absolute; only the two read the cards.
 * - `bout`: the end of a bout: its winner, the cards discarded, those that go back to a hand, and who starts the next one.
 * - `luck`: `by` discarded `card` thanks to Luck.
 * - `won`: the round was won by `by` for `team`, with `cards` left in their hand.
 * - `over`: the game is over.
 */
export type OmensEvent =
  | { kind: "teams"; absolutes: CardKey[]; teams: number[] }
  | { kind: "round"; number: number; starter: string; cards: number[] }
  | { kind: "play"; by: string; front: string; card: CardKey }
  | { kind: "idle"; by: string; card: CardKey }
  | { kind: "law"; by: string; side: Side }
  | { kind: "jealousy"; by: string; with: string; card: CardKey }
  | { kind: "wrath"; by: string; to: string; card: CardKey }
  | { kind: "betrayal"; by: string; from: string; card: CardKey }
  | { kind: "placed"; by: string; front: string; card: CardKey }
  | { kind: "asked"; by: string; to: string; way: SecretWay }
  | { kind: "showed"; by: string; to: string; card?: CardKey }
  | { kind: "exchange"; by: string; with: string }
  | { kind: "exchanged"; players: string[]; cards?: CardKey[] }
  | { kind: "bout"; winner: string; discarded: Fate[]; back: { player: string; card: CardKey }[]; starter: string; pride: boolean }
  | { kind: "luck"; by: string; card: CardKey }
  | { kind: "won"; round: number; by: string; team: number; cards: number }
  | { kind: "over"; winners: string[] }

export type OmensLogEntry = LogEntry<OmensEvent>
export type OmensStep = Step<State, OmensEvent>
