import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/**
 * Default skin, replaced field by field by Sanity (`interface`): the player colours and the behaviour, never a text or an image. One colour for each of the 6 seats a table of Trio can have, every one of them the colour of a number of the owner's faces (the most
 * common pixel of the file named, `_ASSETS/catalog/games/trio/cards`): the turquoise of the 12 (` cartes_TOP_trio_34.png`), the pink of the 5 (`_13`), the orange of the 2 (`_4`), the green of the 6 (`_16`), the purple of the 1 (`_1`) and the red of the 4
 * (`_10`), in that order so that the fewest seats get the colours furthest apart; none is the yellow of the accent (the 10's, the 11's lime and the 7's gold are left out for it), and the blue of the 3 and the dark greens are too dark for the black table.
 */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#28b6be", "#e5318a", "#ef7926", "#42ac46", "#9c2183", "#db1614"],
}
