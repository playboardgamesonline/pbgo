import type { Rank } from "@pbgo/ui/ranks"

/**
 * What the game that has just ended at a table did to the member who asks: their rank points and their experience (`GET /api/<slug>/games/<code>/rank`, `server/rank-change.ts`). The game is written down a moment after it ends, from the request that
 * ended it, so the answer has three stages: not written yet (`recorded` false: ask again), written and not rated (a normal table, or a ranked one that counted for nobody: no rank points to say, but the experience is still there), and rated, with the
 * points it gave or took. The rating itself never goes to a browser, only the points.
 */
export type RankChange = {
  /** The game is written down. */
  recorded: boolean
  /** It counted for the rank. */
  ranked: boolean
  /** The rank points it gave (+) or took (−), null while it is not known and for a game that counted for nobody. */
  points: number | null
  /** The rank the member has in the game once it is counted (the tier and the division, which is all of a rank that goes to a browser): the end screen draws its emblem beside the points. Absent where it is not known. */
  rank?: Rank | null
  /** The experience it gave (XP): one point for each action the member played, whatever the mode. Absent or null while it is not known (or where the project has not applied migration 0026), 0 for a game where they played no action. */
  xp?: number | null
  /** The rank points of a ranked game at every seat of the table whose game counted (the seat is the place at the table, the order of its players), the visitor's included: the end screen writes them beside each player. Absent for a normal game. */
  seats?: { seat: number; points: number }[]
  /** How long the game lasted, in seconds: known to everybody who sits at the table, a guest too. Absent or null while it is not known, or when the start of the game was never told. */
  seconds?: number | null
}

/** Nothing is known yet: the game is not written down, or the visitor has no account to rate. */
export const NO_RANK_CHANGE: RankChange = { recorded: false, ranked: false, points: null }

/** How many times the end screen asks for the rank points of a game that is not written down yet, and how long it waits between two (milliseconds): the first answer comes in about a second, so this gives it more than ten. */
export const RANK_ASKS = { tries: 6, everyMs: 2_000 } as const
