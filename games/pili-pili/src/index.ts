import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/** The game for @pbgo/core, shared by the server and the client: engine, site constants, skin, in-game UI theme and sounds. The board is `Game` of `ui.tsx`, loaded on demand. */
export { GAME } from "@pili-pili/engine"
export * from "./lib/site"
export { DEFAULT_SKIN } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"
export { SOUNDS } from "./lib/sounds"

/**
 * Colors of the game until they are set in /gamemaster/<slug>. The board, the buttons, the announcements and the game over all read them: nothing else in the game holds a colour. Each is a colour of the publisher's files, the measured pixel of the file named
 * (`pipeline-assets/pili-pili`): `surface` is the charcoal of the box (`BOX_01.jpg`, #1f2020), the panels; `surfaceDark` the black of the back of the cards (`cards/back.png`), the edge of the table and everything beyond it; `background` the same black, the screen
 * behind the HUD and the halo of the words laid on the table; `foreground` the white of the box's logo; and the `accent` the chili red of the box's glyphs, for what can be chosen, what is picked and the button that goes on. No font is named here: the lettering is
 * the fonts uploaded to the game's settings by the owner, so the page asks no font service for anything.
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#000000",
    foreground: "#e9eaef",
    accent: "#e30037",
    surface: "#1f2020",
    surfaceDark: "#000000",
  },
}
