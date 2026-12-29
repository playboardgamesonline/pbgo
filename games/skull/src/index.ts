import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/** The game for @pbgo/core, shared by the server and the client: engine, site constants, skin, in-game UI theme and sounds. The board is `Game` of `ui.tsx`, loaded on demand. */
export { GAME } from "@skull/engine"
export * from "./lib/site"
export { DEFAULT_SKIN } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"
export { SOUNDS } from "./lib/sounds"

/** Colours of the game until they are set in the gamemaster, from the front of its box: its magenta (#bf1469), calmed and darkened for the table, and the yellow of the skull's eyes for the accent */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#1f0613",
    foreground: "#fff6ec",
    accent: "#ffd93b",
    surface: "#7a1c4a",
    surfaceDark: "#1f0613",
  },
}
