import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/**
 * Default skin, replaced field by field by Sanity (`interface`): the player colours and the behaviour, never a text or an image. One colour for each of the 8 seats a table of Skull King can have, every one of them a colour of the owner's files (the measured
 * pixels of the file named, `~/Companies/PBGO/_ASSETS/catalog/games/skull-king`), light enough to be read on the dark leather of the table with the plate's shadow, and none of them the gold of the accent: the green of the Parrot cards' frame (`CARD_PARROT_07`),
 * the red of the parrot (the same face), the blue of the Escape's sky (`CARD_ESCAPE`), the lavender of the Pirate Map's pictogram (`PICTOGRAM_MAP`), the teal of the Mermaids' frame (`CARD_MERMAID_SIRENA`), the yellow of the Treasure Chest cards' frame
 * (`CARD_CHEST_07`), the grey of the White Whale's frame (`CARD_WHITE_WHALE`) and the rose of the Kraken's frame (`CARD_KRAKEN`). The first four, the colours of the smaller tables, are the farthest apart.
 */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#419f64", "#e44234", "#5a8bb0", "#b586b3", "#2aa0a5", "#e7bc18", "#afb5b7", "#975f70"],
}
