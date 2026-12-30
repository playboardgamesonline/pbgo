import type { GameLength, OptionDefinitions } from "@pbgo/engine-kit"

/** The score that ends the game in the rules (p. 7). */
export const DEFAULT_TARGET = 200

/**
 * The options of a table, Flip 7's (`games/flip-7/packages/engine/src/options.ts`). They name no text: the words of `targetScore`,
 * `option.targetScore.label` and `option.targetScore.help`, are written in the game's Sanity (Copy, Options and scores).
 *
 * `targetScore` is the only one: the rules say 200, which is the default. A lower one makes a shorter game.
 */
export const OPTIONS: OptionDefinitions = {
  targetScore: {
    type: "number",
    defaultValue: DEFAULT_TARGET,
    min: 50,
    max: 500,
    step: 50,
    group: "parameter",
  },
}

/** The points that end the game: the 200 of the rules, 150 at a table of the usual speed and 100 at a fast one. */
export const goalFor = (length: GameLength): number => ({ short: 100, usual: 150, full: DEFAULT_TARGET })[length]
