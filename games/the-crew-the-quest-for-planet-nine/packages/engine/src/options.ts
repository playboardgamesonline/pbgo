import type { OptionDefinitions, OptionValues } from "@pbgo/engine-kit"
import { FIRST_MISSION, LAST_MISSION } from "./missions"

/** The key of the one option: the mission the table plays (spec, "What a game is on the platform"). */
export const MISSION = "mission"

/**
 * The options of a table. They name no text: the words of an option, `option.<key>.label` and `option.<key>.help`, are written in the game's Sanity (Copy, Options and scores).
 *
 * `mission` is the one option: one game is one mission of the logbook, 1 to 50, played in attempts until it is completed; mission 1 by default. No variant: the Challenge for Three and the missions of
 * one's own are out of the engine (spec, "Not in this spec").
 */
export const OPTIONS: OptionDefinitions = {
  [MISSION]: { type: "number", defaultValue: FIRST_MISSION, min: FIRST_MISSION, max: LAST_MISSION },
}

/** The number of the mission a table plays: its option, normalized when the game was set up. */
export function missionNumberOf(options: OptionValues): number {
  const value = options[MISSION]
  return typeof value === "number" ? value : FIRST_MISSION
}
