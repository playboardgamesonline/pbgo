import type { GameLength, OptionDefinitions } from "@pbgo/engine-kit"
import { ROUNDS } from "./scoring"

/**
 * The options of a table: none. The base game has ten rounds and no setting moves a rule; the advanced cards, the pirates' abilities and the variable card counts of the booklet (pp. 15–19) are
 * later work, each an option of its own when it comes (its words then go to the game's Sanity, `option.<key>.label`, never here).
 */
export const OPTIONS: OptionDefinitions = {}

/** The rounds of the game: the ten of the rules, 7 at a table of the usual speed and 5 at a fast one. The cards still go up by one each round, from one. */
export const goalFor = (length: GameLength): number => ({ short: 5, usual: 7, full: ROUNDS })[length]
