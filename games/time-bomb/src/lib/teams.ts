import type { TeamKey } from "@time-bomb/engine"

/**
 * The colour of each team, from the owner's notes read from the French rulebook (`_ASSETS/catalog/games/timebomb/DESIGN.md`, the text colours of the booklet): the Sherlock team in its steel blue, #006FA0, and the Moriarty team in its crimson, #AD1839,
 * the colours the booklet writes the two teams' names in. The settings' theme has no slot for a team, so they are named here, once, as Flip 7 names the tones of its buttons in its theme; the board draws no colour of its own and is given them.
 */
export const TEAM_COLORS: Readonly<Record<TeamKey, string>> = { sherlock: "#006FA0", moriarty: "#AD1839" }
