import type { SettingsDefaults } from "@pbgo/core/lib/binding"
import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/**
 * Colors of the game until they are set in /gamemaster/<slug>. The board, the buttons, the announcements and the game over all read them: nothing else in the game holds a colour. Each is read on official material: the back of the playing cards on the press
 * kit's photo of the contents (`~/Companies/PBGO/_ASSETS/catalog/games/the-crew/691868_TheCrew_Images_140920/691868_The_Crew_Contents.jpg`, the field of a back, pixels 1490 to 1720 across and 1240 to 1590 down), and the rulebook (`rules.pdf`, rendered by
 * PDFKit at six times its size, where its fills are flat). `surface` is the mean of the back, the middle of the table (the pool of light of the felt) and the panels; `surfaceDark` its median, the felt beyond the light; `background` its darkest tenth, the
 * screen behind the HUD and the halo of the words laid on the table; `foreground` the peach of the rulebook's summary column, the ink it writes on the night (the ATTENTION bar of p. 3), the text; and `accent` the orange frame of the rulebook's example tricks
 * (pp. 4–5), for what can be chosen, what is picked and the announcements' rule. No font is named here: the rulebook is set in City and Vista Sans Narrow, commercial typefaces the owner has no file of, so the lettering stays the platform's until a font file
 * is uploaded to the game's settings (Visual).
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#040616",
    foreground: "#f8d8b4",
    accent: "#de5c39",
    surface: "#182c47",
    surfaceDark: "#060e19",
  },
}

/**
 * Default skin, replaced field by field by Sanity (`interface`): the player colours and the behaviour, never a text or an image. One colour for each of the 5 seats a table of The Crew can have, every one of them a colour of the rulebook (`rules.pdf`, the flat
 * fills of its discs): the blue of the blue cards' disc (p. 5), the pink of the pink cards' disc (pp. 4 and 9), the green and the yellow of their discs (p. 4), and the white figure of the rocket's disc (p. 5). Each reads on the night of the table, and none is
 * the orange of the accent.
 */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#3d8aca", "#d982b0", "#81be76", "#d8b155", "#ffffff"],
}
