import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/**
 * The game for @pbgo/core, shared by the server and the client: the engine (`GAME`), the site constants, the skin and the look of the in-game UI. The board is `Game` of `ui.tsx`, loaded on demand.
 */
export { GAME } from "@skull-king/engine"
export * from "./lib/site"
export { DEFAULT_SKIN } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"

/**
 * Colors of the game until they are set in /gamemaster/<slug>. The board, the buttons, the announcements and the game over all read them: nothing else in the game holds a colour. Each is a colour of the owner's files, the measured pixels of the file named
 * (`~/Companies/PBGO/_ASSETS/catalog/games/skull-king`): `surface` is the leather of the rulebook's backgrounds (`backgrounds/BACKGROUND_LEATHER.jpg`, its average), the middle of the table and the panels; `surfaceDark` the darkest tenth of the same leather, the
 * edge of the table and everything beyond it, so that the table is a dark leather with no grain on it; `background` the black of the back of the cards (`cards/CARD_BACK.png`, its darkest tenth), the screen behind the HUD and the halo of the words laid on the
 * table; `foreground` the parchment of the rulebook (`backgrounds/BACKGROUND_PARCHMENT.jpg`, its median), the text; and the `accent` the gold of the logo's letters (`brand/LOGO_SKULL_KING.png`, its median), for what can be chosen, what is picked and the
 * announcements' rule. No font is named here: the booklet is set in Garamond Premier Pro, an Adobe typeface whose web licence the owner has not confirmed, so the lettering stays the platform's until a font file is uploaded to the game's settings (Visual).
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#040404",
    foreground: "#edddbb",
    accent: "#e5aa34",
    surface: "#4c2514",
    surfaceDark: "#3a1807",
  },
}
