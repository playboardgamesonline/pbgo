import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/** Default skin, replaced field by field by Sanity (`interface`). One colour for each seat: light enough on the dark table, far apart in hue, none of them the orange of the cards */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#7fbcff", "#6fd3a8", "#c3a6ff", "#ff9fce", "#e8dc7a"],
}
