import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/**
 * The game for @pbgo/core, shared by the server and the client: the engine (`GAME`) and the site constants. The board is `Game` of `ui.tsx`, loaded on demand.
 */
export { GAME } from "@skull-king/engine"
export * from "./lib/site"

/** Colors of the game until they are set in /gamemaster/<slug>. */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#13213a",
    foreground: "#f5f2ea",
    accent: "#e8b43a",
    surface: "#1b2c4a",
    surfaceDark: "#0d1729",
  },
}
