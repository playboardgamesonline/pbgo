import type { OptionDefinitions } from "@pbgo/engine-kit"
import { CHARACTERS, NEEDS_VILLAGE, VARIANTS } from "./roles"

/** How long the debate lasts by default, and its bounds, in seconds (reading "The length of the steps"). */
export const DEBATE_SECONDS = 180

/**
 * The options of a table: one switch for each special character (the base game's on, the expansions' off: readings "Which characters a table plays with", "Which characters fit 12 seats"), the Sheriff, the
 * New Moon's variants (reading "Which variants of New Moon"), the buildings of The Village and their Farms (reading "Who gets a building"), whether the Sisters and the Brothers wake again (reading "When the Sisters and the Brothers wake again"), and the length of the debate.
 * Their words are texts of the game, in its Sanity (`option.<key>.label`, `option.<key>.help`), never here.
 */
export const OPTIONS: OptionDefinitions = {
  ...Object.fromEntries(
    CHARACTERS.map((character) => [character.key, { type: "boolean", defaultValue: character.base, ...(NEEDS_VILLAGE.includes(character.key) ? { requires: ["village"] } : {}) }]),
  ),
  sheriff: { type: "boolean", defaultValue: true },
  village: { type: "boolean", defaultValue: false },
  farms: { type: "boolean", defaultValue: false, requires: ["village"] },
  siblingsWake: { type: "boolean", defaultValue: true },
  ...Object.fromEntries(VARIANTS.map((key) => [key, { type: "boolean", defaultValue: false }])),
  double: { type: "choice", defaultValue: "off", choices: [{ value: "off" }, { value: "small" }, { value: "great" }] },
  debateSeconds: { type: "number", defaultValue: DEBATE_SECONDS, min: 60, max: 600, step: 30 },
}
