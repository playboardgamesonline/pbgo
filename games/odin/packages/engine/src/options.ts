import type { OptionDefinitions } from "@pbgo/engine-kit"

/**
 * Odin has no option: the base game as the rulebook has it, for 2 to 6 players, played to 15 points. The other lengths the rulebook offers after a first game (10, 20,
 * a single hand: p. 1) are later work, and so are the expansions, each a boolean option of the group `extension` keyed by its catalog slug when it comes.
 */
export const OPTIONS: OptionDefinitions = {}

/** The points that end the game: a game ends after the deal that leaves a player at 15 or more (p. 1; the reading validated: every game plays to 15). */
export const TARGET_SCORE = 15
