import type { GameLength, OptionDefinitions } from "@pbgo/engine-kit"

/** Which Mission cards the table plays with: every one (the default), the 18 standard ones only, or none, the booklet's first game, five cards each round (p. 4). */
export const MISSION_SETS = ["all", "standard", "none"] as const
export type MissionSet = (typeof MISSION_SETS)[number]

/**
 * The options of a table. Their words are texts of the game, in its Sanity: `option.missions.label`, `option.missions.help` and `option.missions.choice.<value>`, never here.
 */
export const OPTIONS: OptionDefinitions = {
  missions: { type: "choice", defaultValue: "all", choices: MISSION_SETS.map((value) => ({ value })) },
}

/** The Pilis that end the game (p. 5). */
export const PILI_LIMIT = 6

/** The Pilis that end the game: the 6 of the rules, 4 at a fast table. */
export const goalFor = (length: GameLength): number => (length === "short" ? 4 : PILI_LIMIT)
