import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/**
 * The game for @pbgo/core, shared by the server and the client: the engine (`GAME`), the site constants, the skin and the look of the in-game UI. The board is `Game` of `ui.tsx`, loaded on demand.
 */
export { GAME } from "@odin/engine"
export * from "./lib/site"
export { DEFAULT_SKIN } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"

/**
 * Colors of the game until they are set in /gamemaster/<slug>. The board, the buttons, the announcements and the game over all read them: nothing else in the game holds a colour. Each is a colour of the publisher's files, the measured pixel of the file named
 * (`_ASSETS/catalog/games/odin`): `surface` is the mountains of the rulebook's landscape (`BACKGROUND_02.jpg`), the middle of the table and the panels, as the rulebook's panels are blue; `surfaceDark` the purple of the back of the cards (`CARD_BACK.png`), the
 * edge of the table and everything beyond it; `background` the same purple, the screen behind the HUD and the halo of the words laid on the table; `foreground` the white of the rulebook's text and of the logo; and the `accent` the gold of the Vikings' armbands
 * on the faces (`CARD_RED_7.png`), warm on a cold table, for what can be chosen, what is picked and the button that goes on. No font is named here: the lettering is the fonts of the publisher's rulebooks, uploaded to the game's settings by the owner (Norse Bold
 * for the titles, Helvetica Neue for the text, GareonSmooth for the flourishes), so the page asks no font service for anything.
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#251343",
    foreground: "#ffffff",
    accent: "#feb250",
    surface: "#2394b4",
    surfaceDark: "#251343",
  },
}
