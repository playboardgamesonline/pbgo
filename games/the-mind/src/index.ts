import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/** The game for @pbgo/core, shared by the server and the client: engine, site constants, skin, in-game UI theme and sounds. The board is `Game` of `ui.tsx`, loaded on demand. */
export { GAME } from "@the-mind/engine"
export * from "./lib/site"
export { DEFAULT_SKIN } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"
export { SOUNDS } from "./lib/sounds"

/** Colours of the game until they are set in the gamemaster, from the front of its box: the blue of its night for the table, the near black above it behind, the orange of its ground for the accent */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  // Silence is part of the game: a table that waits is a table that plays, so nobody is offered to play for the others before 3 minutes
  turnTimeout: 180,
  theme: {
    background: "#04050d",
    foreground: "#f3f6fb",
    accent: "#f0932c",
    surface: "#263a68",
    surfaceDark: "#04050d",
  },
}
