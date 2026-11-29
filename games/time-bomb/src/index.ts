import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/**
 * The game for @pbgo/core, shared by the server and the client: the engine (`GAME`) and the site constants. No board yet (`Game` of `ui.tsx`): outside production a table can be opened and started through the API, and its page stays on
 * "Loading the table" until the board comes.
 */
export { GAME } from "@time-bomb/engine"
export * from "./lib/site"

/** Colors of the game until they are set in /gamemaster/<slug>. */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#17141a",
    foreground: "#f5f2ea",
    accent: "#c9a36a",
    surface: "#221e26",
    surfaceDark: "#100e12",
  },
}
