import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/** Default skin, replaced field by field by Sanity (`interface`). One colour for each seat: the mat that lies there, in the order of `SETS` of the board, made light enough to be read on the table */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#ff9a52", "#c3a8ff", "#e6b17c", "#ff8088", "#6fd3ee", "#7fe39a"],
}
