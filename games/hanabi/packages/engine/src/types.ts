import type { CardFace, LogEntry, OptionValues, Results, SharedScore, Step, RngPosition } from "@pbgo/engine-kit"
import type { BonusTile, Color, Face, RatingKey, Value } from "./catalogue"

/**
 * Hanabi: the types the engine and the board share.
 *
 * A card is a number in the state: the opaque id it holds (`ids` of the engine-kit). What it is (its face, a colour and a value) comes from the catalogue
 * (`catalogue.ts`), which is constant and never stored (lean state). The views show a card whose face the viewer may see as a `CardFace` of the kit,
 * its id and its face key (`red-3`).
 *
 * What is hidden: the draw pile from everybody, and each hand from its own holder (2019 rulebook, pp. 2, 4). Everything else lies face up.
 */

/**
 * A card in a hand, with what the table knows of it. The notes are what the information given has told about the card (the reading validated for
 * p. 3): the colour and the value it was pointed out for, and the colours and values a piece of information told it it is not. They stay while the
 * card is in the hand and leave with it.
 */
export type HeldCard = {
  id: number
  /** The colour a piece of information pointed the card out for, or `null`. */
  color: Color | null
  /** The value a piece of information pointed the card out for, or `null`. */
  value: Value | null
  /** The colours a piece of information told the card it is not, in the order of `COLORS`. */
  notColors: Color[]
  /** The values a piece of information told the card it is not, lowest first. */
  notValues: Value[]
  /** Shifted slightly out of line by its holder, to remember something about it (p. 7). */
  shifted: boolean
}

/**
 * The state holds ids and numbers only. Every order comes from an array (`seats`, the piles, the rows of the hands, the fireworks in the order of
 * `COLORS`), never from the keys of an object: the state is stored as `jsonb`, which does not keep them.
 *
 * Each id of `ids` is in exactly one place: the draw pile, a hand, a firework or the discard pile.
 */
export type State = {
  /** The options of the table, resolved. */
  options: OptionValues
  /** Player ids in seat order, clockwise: play goes from a seat to the next. */
  seats: string[]
  /** `ids[card]` is the id the card at index `card` of the catalogue holds. A card that goes back into hiding once it was seen (the bonus tile `recycle`) gets a new one. */
  ids: number[]
  /** Saved position of the stream of the shuffle, of the draw of the first player and of the ids that are reissued. */
  rng: RngPosition
  /** The draw pile, top first, face down: nobody sees it. */
  deck: number[]
  /** By seat: the row of the hand as every player sees it, from its left end, where a drawn card goes. */
  hands: HeldCard[][]
  /** By colour, in the order of `COLORS`: the ids laid on its firework, the 1 first. The height of a firework is its count of cards. */
  fireworks: number[][]
  /** The discard pile, oldest first: the cards discarded and the cards played by mistake, face up. */
  discard: number[]
  /** The blue tokens in the box lid, the ones that can be spent: 0 to 8. */
  clues: number
  /** The red tokens in the box lid: 0 to 3, the third ending the game. */
  mistakes: number
  /** The seat whose turn it is; once the game is over, the seat that played last. */
  turn: number
  /** `null` until the last card of the draw pile is drawn; then the turns of the last round still to be played. */
  turnsLeft: number | null
  /**
   * 5 Flamboyants (Grands Feux, p. 11): the bonus tiles still face down, top first, each its index in `BONUS_TILES`. Missing at a table that does not play the
   * expansion, and in a game stored before it existed.
   */
  tiles?: number[]
  /** The bonus tiles turned, in the order they were, face up beside the pile. */
  spentTiles?: number[]
  /**
   * The bonus tile the player of the turn has turned and still has to apply, its index in `BONUS_TILES`: the tiles that ask a choice (information given for
   * free, a card of the discard pile). Their turn ends once it is applied (the `bonus` action). `null` or missing otherwise.
   */
  bonus?: number | null
}

/**
 * What a player can do. On their turn, one of the actions of p. 2, which ends it:
 * - `clue`: give information to `target`, another player, about one colour (`color`) or one value (`value`) of their hand, never both: a blue token is spent
 *   (p. 3).
 * - `discard`: the card of their hand that `card` names goes to the discard pile, and a blue token comes back (p. 4).
 * - `play`: the card goes on its firework, or to the discard pile with a red token (p. 4).
 *
 * At any moment of a game that runs, on their turn or not, on their own hand, which ends no turn and costs nothing (p. 7, the reading validated for the order
 * of a hand):
 * - `move`: the card `card` goes to the place `position` of the row, counted from its left end from 0; the other cards keep their order.
 * - `shift`: the card is shifted slightly out of line (`shifted: true`) or put back in line (`false`).
 *
 * After a play that turned a bonus tile of 5 Flamboyants that asks a choice (Grands Feux, p. 11), the player of the turn applies it, which ends their turn:
 * - `bonus` with `target` and `color` (the tile `colorClue`) or `value` (`numberClue`): the information given for free.
 * - `bonus` with `card`, a card of the discard pile: shuffled into the draw pile (`recycle`), or laid on its firework (`secondChance`).
 */
export type Action =
  | { type: "clue"; playerId: string; target: string; color: Color }
  | { type: "clue"; playerId: string; target: string; value: Value }
  | { type: "discard"; playerId: string; card: number }
  | { type: "play"; playerId: string; card: number }
  | { type: "move"; playerId: string; card: number; position: number }
  | { type: "shift"; playerId: string; card: number; shifted: boolean }
  | { type: "bonus"; playerId: string; target: string; color: Color }
  | { type: "bonus"; playerId: string; target: string; value: Value }
  | { type: "bonus"; playerId: string; card: number }

/** One action, by its type: `ActionOf<"play">`. */
export type ActionOf<T extends Action["type"]> = Extract<Action, { type: T }>

/** The actions a client may send. */
export const CLIENT_ACTIONS = ["clue", "discard", "play", "move", "shift", "bonus"] as const satisfies readonly Action["type"][]

/**
 * What the engine refuses with an `EngineError`, by code: the shared codes, which the platform words, and the game's own, which the binding lists in
 * `ERROR_CODES` and whose messages are written in Sanity.
 */
export const HANABI_ERROR_CODES = [
  "INVALID_PLAYERS", // the table is not 2 to 5 different players
  "GAME_OVER", // the game is over
  "INVALID_ACTION", // malformed: not an action of the game, or a field missing or of the wrong type
  "UNKNOWN_PLAYER", // the player does not sit at the table
  "NOT_YOUR_TURN", // an action of a turn sent by a player whose turn it is not
  "NOT_WAITING", // the game does not wait for this player (a takeover asked for somebody it does not wait for)
  "UNKNOWN_CARD", // the card is not in the player's hand
  "INVALID_TARGET", // the player told is not another player of the table (p. 3)
  "INVALID_CHOICE", // the colour or the value told is none the game lets one name; the card of the discard pile a bonus tile takes is not one it may take
  "INVALID_NUMBER", // the place a card is moved to is not a place of the row
  "NO_CLUE_TOKEN", // no blue token is in the lid: no information can be given (p. 3)
  "CLUE_TOKENS_FULL", // the 8 blue tokens are in the lid: no card can be discarded (p. 4)
] as const
// A turn waiting for its bonus tile (5 Flamboyants) refuses another action of a turn with `INVALID_ACTION`, and a `bonus` with no tile to apply too: the board never sends either
export type HanabiErrorCode = (typeof HANABI_ERROR_CODES)[number]

/** How a game ended (p. 6): the third red token (lost), the five fireworks complete (won at 25), or the last round played (won, with the score). */
export type Ending = "mistakes" | "fireworks" | "lastRound"

/** A bonus tile of 5 Flamboyants that the player of the turn still applies, and what it may take: the ids of the cards of the discard pile it may take (`recycle`, `secondChance`), none for information. */
export type PendingBonus = { player: string; tile: BonusTile; cards: number[] }

/** A card as the view shows a hand: its id, its face where the viewer may see it, its notes and whether it is shifted. */
export type HandCard = {
  id: number
  /** The face, or `null` where the viewer may not see it: their own hand, every hand for a spectator, until the game is over. */
  face: Face | null
  /** What the information told about the card, in view of every player; `null` when the table plays with the notes off (the option `clue-notes`). */
  notes: Notes | null
  shifted: boolean
}

/** What the information told about a card: see `HeldCard`. */
export type Notes = { color: Color | null; value: Value | null; notColors: Color[]; notValues: Value[] }

/** A hand as every viewer reads it: whose it is, and its row from the left end. */
export type PublicHand = { playerId: string; cards: HandCard[] }

/** A firework: its colour and the cards laid on it, the 1 first. */
export type PublicFirework = { color: Color; cards: CardFace<Face>[] }

/**
 * The end of a game, played together (`coop`): every player at rank 1 with the table's score. The board reads the score, its rating (none for a game
 * lost to the third red token) and how the game ended.
 */
export type HanabiResults = Results & { score: number; rating: RatingKey | null; ending: Ending }

export type PlayerView = {
  options: OptionValues
  /** The colours of the table, in the order of `COLORS`: the five of the base game and those of the expansions it plays. */
  colors: Color[]
  /** The colours a piece of information may name: the five of the base game, whatever the expansions. */
  clueColors: Color[]
  /** The best score of the table: 25, or 30 with Avalanche of Colors. */
  topScore: number
  /** The viewer's id when they are at the table, `null` for a spectator or a stranger. */
  me: string | null
  /** Whose turn it is, `null` once the game is over. */
  turn: string | null
  /** What the player of the turn may do besides playing a card, the same for every viewer: `clue` while a blue token is in the lid, `discard` while the lid has room; neither while a bonus tile waits. */
  can: { clue: boolean; discard: boolean }
  /** The bonus tiles of 5 Flamboyants (Grands Feux, p. 11): how many are left face down, and the ones turned, in order; `null` at a table that does not play it. */
  tiles: { left: number; spent: BonusTile[] } | null
  /** The bonus tile the player of the turn still applies, `null` when none waits. */
  bonus: PendingBonus | null
  /** In seat order. */
  hands: PublicHand[]
  /** The fireworks of the table, in the order of `COLORS`. */
  fireworks: PublicFirework[]
  /** Oldest first: the cards discarded and the mistakes, face up, which anyone may look through (p. 4). */
  discard: CardFace<Face>[]
  /** The cards left in the draw pile: its count, never a card. */
  deck: number
  /** The blue tokens in the lid, 0 to 8. */
  clues: number
  /** The red tokens in the lid, 0 to 3. */
  mistakes: number
  /** The turns of the last round still to be played, `null` before it begins. */
  turnsLeft: number | null
  /** The table's score: the sum of the highest card of each firework (p. 6), 0 once the game is lost. */
  score: number
  /** The table's score as the list of the players shows it: one for all of them, out of the most the table can reach. */
  sharedScores: SharedScore[]
  results: HanabiResults | null
}

/**
 * What happened, as plain data: the client turns it into sentences and animations. Everything is public but a draw, which its drawer may not see (p. 4).
 * - `start`: `first` plays the first turn, drawn from the seed.
 * - `clue`: `by` tells `to` about one colour or one value of their hand, pointing at `cards`, the ids of every card of it (none, maybe): a blue token is spent.
 * - `discard`: `by` discards `card`, and a blue token comes back.
 * - `play`: `by` lays `card` on its firework.
 * - `complete`: the firework of `color` holds its 5 (the black one its 1); `bonus` says whether a blue token came back (lost when the 8 are in the lid, and
 *   replaced by a bonus tile at a table that plays 5 Flamboyants).
 * - `tile`: `by` turns the bonus tile `tile` (5 Flamboyants); `clue` says whether a blue token came back with it, `repaired` whether a red token left the lid,
 *   `lost` whether its effect is lost (nothing it may take); a tile that asks a choice is followed by the `clue`, `recycle` or `replay` it gives.
 * - `recycle`: `by` shuffles `card`, from the discard pile, into the draw pile (the tile `recycle`).
 * - `replay`: `by` lays `card`, from the discard pile, on its firework (the tile `secondChance`).
 * - `clue` with `free`: information given by a bonus tile, which spends no blue token.
 * - `mistake`: `by` played `card`, which fits no firework: it goes to the discard pile, and the lid now holds `mistakes` red tokens.
 * - `draw`: `by` draws `card`; in full (with its `face`) for the other players, without it for the drawer and the spectators.
 * - `lastRound`: `by` drew the last card of the draw pile: every player plays once more, `by` last.
 * - `end`: the game is over, how, with its score and its rating.
 */
export type HanabiEvent =
  | { kind: "start"; first: string }
  | ClueEvent
  | { kind: "discard"; by: string; card: CardFace<Face> }
  | { kind: "play"; by: string; card: CardFace<Face> }
  | { kind: "complete"; color: Color; bonus: boolean }
  | { kind: "tile"; by: string; tile: BonusTile; clue: boolean; repaired: boolean; lost: boolean }
  | { kind: "recycle"; by: string; card: CardFace<Face> }
  | { kind: "replay"; by: string; card: CardFace<Face> }
  | { kind: "mistake"; by: string; card: CardFace<Face>; mistakes: number }
  | { kind: "draw"; by: string; card: number; face?: Face }
  | { kind: "lastRound"; by: string }
  | { kind: "end"; ending: Ending; score: number; rating: RatingKey | null }

/** A piece of information given, as the log keeps it: about one colour or one value, never both. */
export type ClueEvent = { kind: "clue"; by: string; to: string; cards: number[]; free?: boolean } & ({ color: Color } | { value: Value })

export type HanabiLogEntry = LogEntry<HanabiEvent>

/** What a step gives back: the new state and what happened, for the platform to keep (the state keeps no log). */
export type HanabiStep = Step<State, HanabiEvent>
