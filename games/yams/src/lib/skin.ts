import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/**
 * Default skin, replaced field by field by Sanity (`interface`): the player colours and the behaviour, never a text or an image. One colour for each seat, light enough to be read on the wine-red table, far apart in
 * hue, none of them the table's red or the gold of the accent.
 */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#8ecae6", "#f2b880", "#a7d49b", "#c3a6f0", "#7fd1c7", "#f4a3c8", "#e6e08a", "#d6d6d6"],
}
