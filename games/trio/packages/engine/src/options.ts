import type { OptionDefinitions, OptionValues } from "@pbgo/engine-kit"

/** The key of the one option, the mode of the table: on, the Spicy mode; off, the Simple mode. */
export const SPICY = "spicy"

/**
 * The options of a table. They name no text: the words of an option, `option.<key>.label` and `option.<key>.help`, are written in the game's Sanity (Copy,
 * Options and scores).
 *
 * `spicy` is the mode the players choose before the game (leaflet p. 2), the same for every seat: off, the Simple mode, the table's default (the reading
 * validated with the spec); on, the Spicy mode. A rule of the game, so a `parameter`. The lobby of the platform cannot offer it yet (reading 7 of the plan in
 * `games/trio/CLAUDE.md`): a table plays the default that the gamemaster sets in Setup › Mechanics, Simple unless they change it. The team rules (pp. 6–8)
 * are out of the engine.
 */
export const OPTIONS: OptionDefinitions = {
  [SPICY]: { type: "boolean", defaultValue: false },
}

/** The two modes (p. 1): Simple, any 3 trios or the 7 trio; Spicy, 2 connected trios or the 7 trio. */
export type Mode = "simple" | "spicy"

/** The mode of a table: Spicy when its option is on, else Simple. */
export function modeOf(options: OptionValues): Mode {
  return options[SPICY] === true ? "spicy" : "simple"
}
