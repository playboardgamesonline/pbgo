import type { OptionDefinitions } from "@pbgo/engine-kit"

/**
 * The options of a table: the two expansions of the platform's catalog, each a boolean of the group `extension` keyed by the expansion's slug there, off by default,
 * the id a lobby ticks it by (`engineOptionsOf` of core). Each shuffles one card into the deck (`EXPANSIONS` of `catalogue.ts`), and both may be played together.
 * Their words are texts of the game, in its Sanity (`option.<key>.label`). The other lengths the rulebook offers after a first game (10, 20, a single hand: p. 1)
 * are later work: a lobby offers no parameter of an engine yet.
 */
export const OPTIONS: OptionDefinitions = {
  "odin-thors-hammer": { type: "boolean", group: "extension", defaultValue: false },
  "odin-grumpy-goat": { type: "boolean", group: "extension", defaultValue: false },
}

/** The points that end the game: a game ends after the deal that leaves a player at 15 or more (p. 1; the reading validated: every game plays to 15). */
export const TARGET_SCORE = 15
