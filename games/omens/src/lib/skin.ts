import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/** Default skin, replaced field by field by Sanity (`interface`). One colour for each seat, light enough on the night blue of the table and none of them the green, the yellow, the red or the blue of the cards */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#f3b8d2", "#b9e3d6", "#c9b6ff", "#ffcfa3", "#a9d3ff", "#e6e0b0"],
}
