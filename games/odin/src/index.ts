import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/**
 * The game for @pbgo/core, shared by the server and the client: the engine (`GAME`), the site constants, the skin and the look of the in-game UI. The board is `Game` of `ui.tsx`, loaded on demand.
 */
export { GAME } from "@odin/engine"
export * from "./lib/site"
export { DEFAULT_SKIN } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"

/**
 * Colors of the game until they are set in /gamemaster/<slug>. The buttons, the announcements, the chat, the windows and the game over all read them. The three grounds are the wood of the table as it is lit on the screen (`ODIN_SURFACE` of the board), so
 * that nothing laid over it is of another colour (the owner, 2026-12-27): `surface` its boards in the middle, for the panels; `surfaceDark` their edge, for the chat and the fields; `background` the same, the screen behind the HUD and the halo of the words laid on
 * the table. `foreground` is the white of the rulebook's text and of the logo; the `accent` the gold of the Vikings' armbands on the faces (`CARD_RED_7.png` of `_ASSETS/catalog/games/odin`), for what can be chosen, what is picked and the button that goes on. No
 * font is named here: the lettering is the fonts of the publisher's rulebooks, uploaded to the game's settings by the owner (Norse Bold for the titles, Helvetica Neue for the text, GareonSmooth for the flourishes), so the page asks no font service for anything.
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#2b1d13",
    foreground: "#ffffff",
    accent: "#feb250",
    surface: "#4d3423",
    surfaceDark: "#2b1d13",
  },
}
