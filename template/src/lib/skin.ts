import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/**
 * Default skin, replaced field by field by Sanity (`interface`): the player colours and the behaviour, never a text or an image. One colour for each seat, light enough to be read on a dark table, far apart in hue.
 * template-look: these are the template's placeholders. A game takes its own from the publisher's files (the measured pixel of the file named in the comment, as Odin's skin does), none of them the colour of its
 * table or of its accent; `pnpm check:game <slug> --stage board` fails while this line is here.
 */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#f08a7a", "#f0c36a", "#9fd98a", "#6fcfd0", "#86a8f2", "#b89cf0", "#eb8cc4", "#d6d6d6"],
}
