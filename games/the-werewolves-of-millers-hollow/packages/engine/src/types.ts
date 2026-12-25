import type { CardFace, RngPosition, OptionValues, Results, Step, Submissions, Timer } from "@pbgo/engine-kit"
import type { RoleKey, Special, Winner } from "./roles"

/**
 * The Werewolves of Miller's Hollow: the types the engine and the board share.
 *
 * A card is an index of the deck of the game (`cards`), which says the character it shows, and holds an opaque id (`ids`) the views name it by: a view shows the id and the character of a card only to who may know
 * it. A seat holds one card (`held`); with the Thief, two cards lie in the middle (`middle`).
 *
 * Hidden: the cards of the living (but to the Werewolves, who know one another, and to the dead, who see everything), the two cards of the middle, who the lovers are, what the Seer saw, what the Werewolves point
 * at (but to them, and to the Little Girl who spies), the Witch's potions and the votes until they are counted. Public: who is alive, the cards of the dead, the Sheriff, the step the game is on and the votes
 * once counted.
 */

/** A card a viewer knows: its id and its character. */
export type Face = CardFace<RoleKey>

/**
 * Where the game stands.
 * - The night: `thief` and `cupid` on the first night only (the setup round, p. 12), then `seer`, `wolves` (and the Little Girl) and `witch` (pp. 13–14). A step of a character the table plays with is called
 *   every night, whether its card is dealt, alive or not, so that nobody learns it from the time (reading "Hiding who is still alive at night").
 * - The day: `election` of the Sheriff on the first day (reading "When the Sheriff is elected"), `debate`, `vote` (pp. 15–17), and the choices the dead make: `hunter` (p. 5) and `succession` (p. 9).
 * - `over`.
 */
export type Phase = "thief" | "cupid" | "seer" | "wolves" | "witch" | "election" | "debate" | "vote" | "hunter" | "succession" | "over"

/** The steps of the night, in order. */
export const NIGHT_STEPS = ["thief", "cupid", "seer", "wolves", "witch"] as const satisfies readonly Phase[]
export type NightStep = (typeof NIGHT_STEPS)[number]

/** Where the game goes once the deaths of a moment are settled: the morning goes to the election or the debate, the vote to the night. */
export type After = "morning" | "night"

/** A vote given for nobody (an abstention, or a Hunter who shoots nobody). */
export const NOBODY = -1

/**
 * The state holds ids and numbers only. Every order comes from an array in seat order; the `Submissions` are lookups by player id, read in seat order.
 */
export type State = {
  /** The options of the table, resolved: one boolean for each special character and the Sheriff, and `debateSeconds`. */
  options: OptionValues
  /** Player ids in seat order. */
  seats: string[]
  /** Saved position of the stream of the game (the deal, the Little Girl's luck, the choices made at random). */
  rng: RngPosition
  /** `cards[card]` is the character of the card at index `card` of the deck (an index of `ROLE_KEYS`). */
  cards: number[]
  /** `ids[card]` is the opaque id the card holds, from a side stream: it says nothing of the character. */
  ids: number[]
  /** By seat: the card the player holds. */
  held: number[]
  /** The cards in the middle, with the Thief (p. 9); empty without. */
  middle: number[]
  /** The seat the Thief was dealt to, who saw the middle; `null` when nobody was dealt the Thief. */
  thief: number | null
  /** By seat: alive. */
  alive: boolean[]
  /** The two lovers, as seats, once Cupid has chosen; empty before and without Cupid. */
  lovers: number[]
  /** The seat of the Sheriff, or `null`. */
  sheriff: number | null
  /** The Witch's potions still to use (p. 7). */
  heal: boolean
  poison: boolean
  /** The night going on, or the last one, from 1. */
  night: number
  /** The day going on, or the last one; 0 during the first night. */
  day: number
  phase: Phase
  /** The clock of the step, from the time the step began; `null` when the time is not known (before the game goes live, in a test). */
  timer: Timer | null
  /** The Werewolves' step: the seat each living Werewolf points at, until the step ends. */
  picks: Submissions<number>
  /** The Werewolves' step: the Little Girl spies this night. */
  spied: boolean
  /** The night's victim once the Werewolves have chosen (the Little Girl, when caught), or `null`. */
  victim: number | null
  /** The Witch healed the victim this night. */
  healed: boolean
  /** The player the Witch poisoned this night, or `null`. */
  poisoned: number | null
  /** The election and the vote: the seat each living player votes for (`NOBODY` for none), until the vote is counted. */
  votes: Submissions<number>
  /** The debate: the living players who are ready to vote. */
  ready: Submissions<boolean>
  /** The dead Hunters who still have to shoot, in order of death. */
  shooters: number[]
  /** The dead Sheriff who still has to name a successor, or `null`. */
  successor: number | null
  /** Where the game goes once the deaths of the moment are settled. */
  after: After
  /** Who won, once the game is over. */
  winner: Winner | null
}

/**
 * What a player can do. A target is a player id.
 * - `steal`: the Thief takes the card `card` of the middle (its id), or keeps their own (`null`) (p. 9).
 * - `couple`: Cupid makes the two players `targets` lovers, themselves possibly (p. 6).
 * - `see`: the Seer sees the card of `target` (p. 13).
 * - `bite`: a Werewolf points at `target`; they may point again until the step ends (p. 13).
 * - `spy`: the Little Girl spies on the Werewolves (p. 8).
 * - `potion`: the Witch heals the victim (`heal`) and poisons `poison` (or nobody) (p. 14).
 * - `ready`: a living player is ready to end the debate.
 * - `vote`: a living player votes for `target`, or for nobody (`null`); they may vote again until the vote is counted (p. 17). The same action elects the Sheriff.
 * - `shoot`: the dead Hunter eliminates `target`, or nobody (`null`) (p. 5).
 * - `name`: the dead Sheriff names `target` as their successor (p. 9).
 * - `timeout`: the clock's, at the end of a step; no player sends it.
 */
export type Action =
  | { type: "steal"; playerId: string; card: number | null; at?: number }
  | { type: "couple"; playerId: string; targets: string[]; at?: number }
  | { type: "see"; playerId: string; target: string; at?: number }
  | { type: "bite"; playerId: string; target: string; at?: number }
  | { type: "spy"; playerId: string; at?: number }
  | { type: "potion"; playerId: string; heal: boolean; poison: string | null; at?: number }
  | { type: "ready"; playerId: string; at?: number }
  | { type: "vote"; playerId: string; target: string | null; at?: number }
  | { type: "shoot"; playerId: string; target: string | null; at?: number }
  | { type: "name"; playerId: string; target: string; at?: number }
  | { type: "timeout"; playerId: "system"; at: number }

export const CLIENT_ACTIONS = ["steal", "couple", "see", "bite", "spy", "potion", "ready", "vote", "shoot", "name"] as const satisfies readonly Action["type"][]

/** The action of the clock. */
export const TIMEOUT = "timeout"

/** How a player died: at night (the Werewolves, the poison and the Little Girl's fright look the same in the morning, p. 15), of grief, by the vote or by the Hunter's shot. */
export type Cause = "night" | "grief" | "lynch" | "shot"

/**
 * What happened, for the log of the table: ids and numbers, never words. A seat is an index of the table.
 * - `night`, `day`: a night or a day begins.
 * - `stole`: the Thief's swap, to the Thief: the card taken, or `null`.
 * - `lovers`: the two lovers, to them and to Cupid.
 * - `seen`: the card the Seer saw, to the Seer.
 * - `victim`: the Werewolves' choice, to them: a seat or `null`.
 * - `caught`: the Little Girl was caught, to her and to the Werewolves.
 * - `potions`: the Witch's choices, to the Witch.
 * - `death`: a player dies and their card is revealed.
 * - `calm`: a morning with no death.
 * - `sheriff`: a Sheriff is elected or named.
 * - `votes`: the votes once counted, by seat (`NOBODY` for none and for the dead), and who they chose (`null` for nobody).
 * - `shot`: the Hunter's shot (`null`: nobody).
 * - `end`: who won.
 */
export type WerewolfEvent =
  | { type: "night"; night: number }
  | { type: "day"; day: number }
  | { type: "stole"; card: Face | null }
  | { type: "lovers"; seats: number[] }
  | { type: "seen"; seat: number; card: Face }
  | { type: "victim"; seat: number | null }
  | { type: "caught"; seat: number }
  | { type: "potions"; healed: number | null; poisoned: number | null }
  | { type: "death"; seat: number; card: Face; cause: Cause }
  | { type: "calm" }
  | { type: "sheriff"; seat: number; by: "election" | "succession" }
  | { type: "votes"; kind: "election" | "lynch"; votes: number[]; chosen: number | null }
  | { type: "shot"; seat: number; target: number | null }
  | { type: "end"; winner: Winner }

export type WerewolfStep = Step<State, WerewolfEvent>

/** A seat as a viewer sees it. */
export type SeatView = {
  id: string
  alive: boolean
  /** The card, when the viewer may know it. */
  card: Face | null
  sheriff: boolean
  /** In the election, the vote and the debate: the player has voted, or is ready. */
  done: boolean
}

/** What the viewer knows of their own place in the game. */
export type MeView = {
  seat: number
  card: Face
  /** The other lover, when the viewer is one. */
  lover: string | null
  /** The lovers, to Cupid. */
  lovers: string[]
  /** The other Werewolves, to a Werewolf. */
  wolves: string[]
  /** The cards of the middle, to the Thief. */
  middle: Face[]
  /** It is the viewer's step: they have something to choose now. */
  acting: boolean
  /** The Werewolves' step, to a Werewolf: what each living Werewolf points at (`null`: nothing yet). */
  picks: { playerId: string; target: string | null }[]
  /** The Werewolves' step, to the Little Girl who spies: what the Werewolves point at, without who. */
  peek: string[]
  /** The Werewolves' step, to a Werewolf: the Little Girl spies. */
  spying: boolean
  /** The Witch's step, to the Witch: the victim, while she has her healing potion. */
  victim: string | null
  /** The Witch's potions, to the Witch. */
  potions: { heal: boolean; poison: boolean } | null
  /** The viewer's own vote while it is open (`null`: none). */
  vote: string | null
}

export type PlayerView = {
  phase: Phase
  night: number
  day: number
  /** What the table plays with, which every player knows: the Werewolves, the special characters on, and the Sheriff. */
  mix: { wolves: number; specials: Special[]; sheriff: boolean; thief: boolean }
  players: SeatView[]
  /** The viewer at the table, or `null` for anybody outside it. */
  me: MeView | null
  /** The viewer may write in the table's chat now: alive, and in a step of the day (reading "Speaking online"). */
  canSpeak: boolean
  timer: { seconds: number } | null
  results: Results | null
}
