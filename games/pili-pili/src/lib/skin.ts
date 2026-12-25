import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/**
 * Default skin, replaced field by field by Sanity (`interface`): the player colours and the behaviour, never a text or an image. One colour for each of the 8 seats a table of Pili Pili can have, every one of them a colour of the publisher's files (the measured
 * pixel of the file named), light enough to be read on the charcoal table with the plate's shadow, and none of them the chili red of the accent: the sky blue, the orange, the green, the yellow and the teal of the number cards (`n-11`, `n-41`, `n-22`, `n-33`,
 * `n-16`), the white of the box's logo (`BOX_01.jpg`), the deep blue and the lime of the cards (`n-5`, `n-28`), these last two the pair nearest in look, so they meet only at a table of seven or eight.
 */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#48c0f3", "#eb6f05", "#66b52d", "#ffef03", "#5ebba2", "#e9eaef", "#007bc3", "#cad601"],
}
