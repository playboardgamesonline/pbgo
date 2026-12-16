import type { OptionDefinitions } from "@pbgo/engine-kit"

/** Which Mission cards the table plays with: every one (the default), the 18 standard ones only, or none, the booklet's first game, five cards each round (p. 4). */
export const MISSION_SETS = ["all", "standard", "none"] as const
export type MissionSet = (typeof MISSION_SETS)[number]

/**
 * The options of a table. Their words are texts of the game, in its Sanity: `option.missions.label`, `option.missions.help` and `option.missions.choice.<value>`, never here.
 */
export const OPTIONS: OptionDefinitions = {
  missions: { type: "choice", defaultValue: "all", choices: MISSION_SETS.map((value) => ({ value })) },
}
