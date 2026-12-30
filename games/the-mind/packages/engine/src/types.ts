import type { OptionValues, Results, RngPosition, SharedScore, Step, SYSTEM_PLAYER, Timer } from "@pbgo/engine-kit"

/** The cards are numbered 1 to 100. In the state a card is its number over a thousand for each level, so that a card is never mistaken for a count or a seat, nor the 52 of a level for the one still on the table from the level before */
export const TOTAL = 100
const LEVEL = 1000
export const cardNumbered = (value: number, level: number): number => level * LEVEL + value
export const valueOf = (card: number): number => card % LEVEL

/** The levels to clear, by number of players */
export const LEVELS: Record<number, number> = { 2: 12, 3: 10, 4: 8 }
/** What clearing a level gives */
export const REWARDS: Record<number, "star" | "life"> = { 2: "star", 3: "life", 5: "star", 6: "life", 8: "star", 9: "life" }
/** The cards of the box: nobody ever has more */
export const MAX_LIVES = 5
export const MAX_STARS = 3

export type PlayerState = {
  id: string
  /** The cards of the level still in hand, the lowest first */
  hand: number[]
  /** `focus`: the player has laid their hand on the table */
  ready: boolean
  /** `playing`: the player has raised their hand for a star */
  star: boolean
  /** `playing`: the player said no to the star that others ask for */
  against: boolean
  /** When the server last let the time pass for this player, who is away */
  waitedAt: number | null
}

/** `focus`: everybody gathers before the cards are played; `playing`: no turns, whoever feels it is time plays their lowest card; `counting`: everybody is ready, and the clock counts down to the first card; `cleared`: the last card of a level is out, the clock of the break deals the next one */
export type Phase = "focus" | "counting" | "playing" | "cleared" | "over"

/** How long the board takes from the last card of a level to the card of the next level in its place, in seconds: the cards are dealt then. Longer when the level gave a life or a star, which is shown first (`LEVEL_MOMENT` of the board) */
export const NEXT_LEVEL_SECONDS = { bare: 4.5, reward: 6 }

/** The count before everybody may play, once they are all ready: 3, 2, 1 */
export const READY_SECONDS = 3

export type State = {
  options: OptionValues
  /** Saved position of the stream of the shuffles. Secret */
  rng: RngPosition
  players: PlayerState[]
  phase: Phase
  /** The levels to clear, from the speed of the table (`goalFor`). Absent for a table set up with none: the rulebook's */
  goal?: number
  level: number
  lives: number
  stars: number
  /** The cards of the level played in the middle, the last one on top */
  pile: number[]
  /** The cards of the level out of the hands without having been played, in the order they went: after a mistake. Face up */
  aside: number[]
  /** The lowest card of each player, which a star has everybody show: seen by all until the table is ready again, and still in the hands, to be played like any other */
  shown?: Shown[]
  /** The clock of the break between two levels */
  break?: Timer
  /** The clock of the count before the cards are played */
  count?: Timer
  /** When the last thing happened, for the player who is played for. Null when nobody told the time */
  since: number | null
}

/** Cards that leave the hands without being played, with whose they were */
export type Shown = { playerId: string; card: number }

export type GameEvent =
  | { type: "ready"; playerId: string }
  | { type: "focused" }
  | { type: "played"; playerId: string; card: number }
  /** Somebody held lower cards: they are shown and set aside, and the table loses a life */
  | { type: "mistake"; playerId: string; card: number; shown: Shown[]; lives: number }
  | { type: "stopped"; playerId: string }
  /** Raises their hand for a star, or lowers it */
  | { type: "starAsked"; playerId: string; agree: boolean }
  /** Says no to the star that others ask for. `over`: enough hands can no longer go up, so they all go down */
  | { type: "starRefused"; playerId: string; over: boolean }
  /** `voters`: who raised their hand */
  | { type: "star"; voters: string[]; shown: Shown[]; stars: number }
  | { type: "levelCleared"; level: number; reward: "star" | "life" | null }
  | { type: "level"; level: number }
  | { type: "ended"; won: boolean }

export type GameStep = Step<State, GameEvent>

/** The action of the clock that ends the count before the cards */
export const GO = "go"

/** The actions a player sends: anything else is refused before the rules see it */
export const CLIENT_ACTIONS = ["ready", "play", "stop", "star"] as const

export type Action = (
  | { type: "ready"; playerId: string }
  | { type: "play"; playerId: string; card: number }
  | { type: "stop"; playerId: string }
  /** The vote for a star: raises their hand (`agree`), or lowers it; a player whose hand is down says no */
  | { type: "star"; playerId: string; agree: boolean }
  /** The clock's: the count before the cards is over */
  | { type: typeof GO; playerId: typeof SYSTEM_PLAYER }
) & { at?: number }

export type PlayerView = {
  phase: Phase
  options: OptionValues
  me: { id: string; hand: number[] } | null
  players: { id: string; cardCount: number; ready: boolean; star: boolean; against: boolean }[]
  /** How many raised hands throw a star */
  handsNeeded: number
  level: number
  levels: number
  /** What clearing this level gives */
  reward: "star" | "life" | null
  lives: number
  stars: number
  /** The card on top of the middle (null: none yet at this level), the one it covers, and how many lie there */
  pile: { top: number | null; under: number | null; count: number }
  /** The cards set aside at this level, face up */
  aside: number[]
  /** The cards that a star has everybody show, still in their hands: none once the table is ready */
  shown: Shown[]
  sharedScores: SharedScore[]
  results: Results | null
}
