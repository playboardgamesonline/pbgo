import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/** The game for @pbgo/core, shared by the server and the client: engine, site constants, skin, in-game UI theme and sounds. The board is `Game` of `ui.tsx`, loaded on demand. */
export { GAME } from "@schadenfreude/engine"
export * from "./lib/site"
export { DEFAULT_SKIN } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"
export { SOUNDS } from "./lib/sounds"

/**
 * Colors of the game until they are set in /gamemaster/<slug>. The board, the buttons, the announcements and the game over all read them: nothing else in the game holds a colour. Measured on the
 * publisher's pictures: `surface` is the red of the box front (#dc3433) at 72 % of its lightness and saturation, `surfaceDark` and `background` the black of its horse, `accent` the yellow of the castle on the score track.
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#0c060d",
    foreground: "#f6efe2",
    accent: "#fdb129",
    surface: "#933030",
    surfaceDark: "#0c060d",
  },
}
