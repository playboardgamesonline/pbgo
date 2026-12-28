import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/**
 * Default skin, replaced field by field by Sanity (`interface`): the player colours and the behaviour, never a text or an image. The colours are those of the five markers of the score track (the yellow archer, the green witch, the navy
 * knight, the magenta queen, the orange viking), as seen on the publisher's pictures, the navy and the magenta lighter so that they are read on the red table.
 */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#f4d545", "#4fc98a", "#93abf0", "#f277bd", "#ff8a4c"],
}
