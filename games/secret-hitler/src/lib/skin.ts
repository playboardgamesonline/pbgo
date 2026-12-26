import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/**
 * Default skin, replaced field by field by Sanity (`interface`): the player colours and the behaviour, never a text or an image. One colour for each of the ten seats, light enough to be read on the
 * dark brown table, far apart in hue, and none of them the blue of the Liberals or the red of the Fascists, so that a seat's colour never reads as a party. Stand-ins until the owner's art: the box has
 * no player colours of its own.
 */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#f0d264", "#9fd98a", "#6fcfc0", "#b89cf0", "#eb8cc4", "#d6d6d6", "#c9e07a", "#f5b97a", "#a8c8a0", "#d9b8f0"],
}
