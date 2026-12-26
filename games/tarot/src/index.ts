import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/** The game for @pbgo/core, shared by the server and the client: engine, site constants, skin, in-game UI theme and sounds. The board is `Game` of `ui.tsx`, loaded on demand. */
export { GAME } from "@tarot/engine"
export * from "./lib/site"
export { DEFAULT_SKIN } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"
export { SOUNDS } from "./lib/sounds"

/**
 * Colors of the game until they are set in /gamemaster/<slug>. A traditional game has no box to take them from, so they are the platform's own, the colours of its card back (`content`: the brand's black, its
 * ivory and its gold) on a bronze table, the brown of the old Tarot cards, darkened to a felt: `surface` the middle of the table, `surfaceDark` its edge and the panels, `background` the black of the back, `foreground` its
 * ivory, `accent` its gold. No font is named: the kit's lettering is used until a font is uploaded to the game's settings.
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#060606",
    foreground: "#f3ecdc",
    accent: "#c8a14e",
    surface: "#3b2b1c",
    surfaceDark: "#1a120a",
  },
}
