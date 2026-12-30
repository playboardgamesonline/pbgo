/**
 * How long a table wants its game to be, from the speed its host picked: `short` for a fast table, `usual` for a normal one, `full` for the length of the rulebook (a slow table, or one with no timer).
 * A game whose length can move says what each means in `GameDefinition.goalFor`; the others have one length.
 */
export type GameLength = "short" | "usual" | "full"

/**
 * The part of a new state that keeps the goal the table was set up with (`SetupArgs.goal`): the points, the tokens or the rounds that end the game. Spread it in the state of `setupStep`. A game set up with none keeps none, and is
 * played to the rulebook's, as every table was before goals: read it as `s.goal ?? <the rulebook's>`.
 */
export function keptGoal({ goal }: { goal?: number }): { goal?: number } {
  if (goal === undefined) return {}
  if (!Number.isInteger(goal) || goal < 1) throw new RangeError(`The goal of a game is a whole number from 1, got ${String(goal)}`)
  return { goal }
}
