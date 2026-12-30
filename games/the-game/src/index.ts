import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/** The game for @pbgo/core, shared by the server and the client: engine, site constants, skin, in-game UI theme and sounds. The board is `Game` of `ui.tsx`, loaded on demand. */
export { GAME } from "@the-game/engine"
export * from "./lib/site"
export { DEFAULT_SKIN } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"
export { SOUNDS } from "./lib/sounds"

/** Colours of the game until they are set in the gamemaster, from the front of its box: the burnt orange of its sides, darker, for the table, the near black of its middle behind it, its orange for the accent */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#120604",
    foreground: "#f3efe4",
    accent: "#ff8a3c",
    surface: "#7d3212",
    surfaceDark: "#120604",
  },
}
