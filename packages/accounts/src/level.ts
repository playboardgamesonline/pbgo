// The level of a member, worked out from their experience (XP, the `xp` column of `profiles`, migration 0023). Only the points are stored; the table of levels is this file's, so that it can change with no migration.
// Level 1 is where everybody starts, with 0 XP. Going from level `n` to `n + 1` takes `LEVEL_FIRST_STEP + LEVEL_STEP_GROWTH * (n - 1)` points: 100 for level 2, 150 more for level 3, 200 more for level 4, and so on, so that the first levels come within a few games and the later ones ask for more.
// A member earns one point for each action they play, in any game and any mode (about 30 in a usual game), so level 2 comes after three or four games, level 3 after eight or nine, level 5 after about twenty-five and level 10 after about ninety.

/** The points that level 2 takes, from level 1. */
export const LEVEL_FIRST_STEP = 100
/** How many more points each level takes than the one before it. */
export const LEVEL_STEP_GROWTH = 50

/** The level of a member, and where their points stand between it and the next one. */
export type Level = {
  level: number
  /** Their points in all. */
  xp: number
  /** The points at which this level began. */
  from: number
  /** The points at which the next level begins. */
  to: number
}

/** The points a member needs in all to be at `level` (0 for level 1 and under). */
export function xpToReach(level: number): number {
  const steps = Math.max(0, Math.floor(level) - 1)
  return LEVEL_FIRST_STEP * steps + (LEVEL_STEP_GROWTH * steps * (steps - 1)) / 2
}

/** The level of a member with this many points. Anything that is not a whole number of points, zero or more, counts as 0. */
export function levelOf(xp: number): Level {
  const points = Number.isSafeInteger(xp) && xp > 0 ? xp : 0
  // The root of the sum above, then put right where the floating point is off by one
  const a = LEVEL_STEP_GROWTH / 2
  const b = LEVEL_FIRST_STEP - a
  let level = 1 + Math.floor((-b + Math.sqrt(b * b + 4 * a * points)) / (2 * a))
  while (level > 1 && xpToReach(level) > points) level--
  while (xpToReach(level + 1) <= points) level++
  return { level, xp: points, from: xpToReach(level), to: xpToReach(level + 1) }
}

/** How far a member is from their level to the next, from 0 to 1. */
export const levelProgress = ({ xp, from, to }: Level): number => (to > from ? (xp - from) / (to - from) : 0)
