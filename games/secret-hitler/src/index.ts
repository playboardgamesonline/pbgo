import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/** The game for @pbgo/core, shared by the server and the client: engine, site constants, skin, in-game UI theme and sounds. The board is `Game` of `ui.tsx`, loaded on demand. */
export { GAME } from "@secret-hitler/engine"
export * from "./lib/site"
export { DEFAULT_SKIN } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"
export { SOUNDS } from "./lib/sounds"

/**
 * Colors of the game until they are set in /gamemaster/<slug>. The board, the buttons, the announcements and the game over all read them: nothing else in the game holds a colour.
 * Stand-ins from the box's look, read by eye from the photos of the table study (`table.md`): the publisher gives out no colour file and the owner has not chosen the art yet (table study, Open
 * points), so none of them is a measured pixel. `surface` is the warm dark brown of the boards' wood-and-paper world taken down to about 72 % (the family's rule), `surfaceDark` and `background` a deep
 * sepia, `foreground` the cream paper of the tiles and ballots, `accent` the orange of the title lettering. Measure them again from the chosen art when it is in Sanity. No font is named: the fonts are
 * the publisher's, uploaded to the game's settings.
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#1a120e",
    foreground: "#f1e4c4",
    accent: "#e8763a",
    surface: "#4a3428",
    surfaceDark: "#1a120e",
  },
}
