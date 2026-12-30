import type { GameCompare } from "./game-compare"
import { FEW_ANSWERS, type Score } from "./survey-scores"

/**
 * What goes well and what does not, for the Games page of the gamemaster (`/gamemaster/games`): the share of the tables left before their end and the mark of the players, each good, to watch or bad, and the games to look at first. Pure
 * (no I/O) for the tests.
 */

export type Tone = "good" | "watch" | "bad"

/** Up to this percent of the tables left early, all is well; over the second one, something is wrong. */
export const LEFT_WATCH = 20
export const LEFT_BAD = 35
/** From this mark out of 5, players like the game; under the second one, they do not. */
export const MARK_GOOD = 4
export const MARK_BAD = 3
/** Under this many tables, a share says little: one table moves it by more than ten points. */
export const FEW_TABLES = 10

export const leftTone = (left: number | null): Tone | null => (left === null ? null : left <= LEFT_WATCH ? "good" : left <= LEFT_BAD ? "watch" : "bad")
export const markTone = (mean: number | null): Tone | null => (mean === null ? null : mean >= MARK_GOOD ? "good" : mean >= MARK_BAD ? "watch" : "bad")

/** The tables of every game together, and how many of them were left before the end. */
export function leftOverall(games: readonly Pick<GameCompare, "endedTables" | "leftTables">[]): { left: number; ended: number; share: number | null } {
  const left = games.reduce((n, g) => n + g.leftTables, 0)
  const ended = games.reduce((n, g) => n + g.endedTables, 0)
  return { left, ended, share: ended ? Math.round((left / ended) * 100) : null }
}

export type Issue = { game: string; kind: "left" | "mark"; tone: "watch" | "bad"; value: number; of: number }

/** What is wrong, the worst first: each figure that is not good and rests on enough tables or answers to be believed. A figure is as bad as it is far past its limit, so a mark and a share can be put in one order. */
export function issuesOf(games: readonly Pick<GameCompare, "game" | "left" | "endedTables">[], scores: ReadonlyMap<string, Pick<Score, "mean" | "answers">>): Issue[] {
  const issues: (Issue & { force: number })[] = []
  for (const g of games) {
    const left = leftTone(g.left)
    if (left && left !== "good" && g.endedTables >= FEW_TABLES) issues.push({ game: g.game, kind: "left", tone: left, value: g.left!, of: g.endedTables, force: (g.left! - LEFT_WATCH) / (LEFT_BAD - LEFT_WATCH) })
  }
  for (const [game, s] of scores) {
    const mark = markTone(s.mean)
    if (mark && mark !== "good" && s.answers >= FEW_ANSWERS) issues.push({ game, kind: "mark", tone: mark, value: s.mean!, of: s.answers, force: (MARK_GOOD - s.mean!) / (MARK_GOOD - MARK_BAD) })
  }
  return issues.sort((a, b) => b.force - a.force || a.game.localeCompare(b.game)).map(({ force: _, ...issue }) => issue)
}
