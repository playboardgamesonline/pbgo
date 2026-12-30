import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/** Default skin, replaced field by field by Sanity (`interface`). One colour for each seat: light enough on the dark table, far apart in hue */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#ffb35c", "#86c5ff", "#7fd8a4", "#e39bff"],
}
