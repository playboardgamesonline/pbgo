import type { OptionDefinitions } from "@pbgo/engine-kit"

/** How long the debate lasts by default, and its bounds, in seconds (reading "The length of the steps"). */
export const DEBATE_SECONDS = 180

/**
 * The options of a table: one switch for each special character and for the Sheriff, all on by default (reading "Which characters a table plays with"), and the length of the debate. Their words are texts of the
 * game, in its Sanity (`option.<key>.label`, `option.<key>.help`), never here.
 */
export const OPTIONS: OptionDefinitions = {
  thief: { type: "boolean", defaultValue: true },
  cupid: { type: "boolean", defaultValue: true },
  littleGirl: { type: "boolean", defaultValue: true },
  witch: { type: "boolean", defaultValue: true },
  hunter: { type: "boolean", defaultValue: true },
  sheriff: { type: "boolean", defaultValue: true },
  debateSeconds: { type: "number", defaultValue: DEBATE_SECONDS, min: 60, max: 600, step: 30 },
}
