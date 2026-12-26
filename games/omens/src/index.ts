import type { SettingsDefaults } from "@pbgo/core/lib/binding"
import logo from "./components/board/art/logo.png"

/** The game for @pbgo/core, shared by the server and the client: engine, site constants, skin, in-game UI theme and sounds. The board is `Game` of `ui.tsx`, loaded on demand. */
export { GAME } from "@omens/engine"
export * from "./lib/site"
export { DEFAULT_SKIN } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"
export { SOUNDS } from "./lib/sounds"

/** The publisher's logo, and the colours of the game until they are set in the gamemaster, those of its cards: the purple of the laurels, darkened, for the table, their night blue behind it, their gold for the accent and the ivory of their numbers */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  logo: logo.src,
  theme: {
    background: "#141a30",
    foreground: "#f1efe6",
    accent: "#e6b042",
    surface: "#322d5c",
    surfaceDark: "#141a30",
  },
}
