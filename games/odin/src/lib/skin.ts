import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/**
 * Default skin, replaced field by field by Sanity (`interface`): the player colours and the behaviour, never a text or an image. One colour for each of the 6 seats a table of Odin can have, every one of them a colour of the publisher's files (the measured pixel of the
 * file named), light enough to be read on the table with the plate's shadow, 50 degrees of hue apart or more, and none of them the gold of the accent or the blue of the table: the pink, the green and the orange of the diamonds of the faces (`CARD_PINK_7.png`,
 * `CARD_GREEN_7.png`, `CARD_ORANGE_7.png`), the sky and the snow of the rulebook's landscape (`BACKGROUND_02.jpg`) and the lavender of the shields on the back of the cards (`CARD_BACK.png`).
 */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#f573af", "#4abc74", "#7dcfe7", "#ed8129", "#776ba9", "#def2f9"],
}
