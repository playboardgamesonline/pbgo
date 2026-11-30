import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/**
 * The game for @pbgo/core, shared by the server and the client: the engine (`GAME`), the site constants and the look of the in-game UI. The board is `Game` of `ui.tsx`, loaded on demand. No sound is declared: the game is silent until the owner asks
 * for its sounds.
 */
export { GAME } from "@time-bomb/engine"
export * from "./lib/site"
export { UI_THEME } from "./lib/ui-theme"

/**
 * Colors of the game until they are set in /gamemaster/<slug>: the owner's notes read from the French rulebook (`_ASSETS/catalog/games/timebomb/DESIGN.md`), never picked by eye. The screen behind the HUD and the edge of the table are the booklet's
 * near-black (#121311), the middle of the table is the dark slate of its text (#233040), the text over them is its white for a dark ground (#FFFFFF) and the accent (the buttons, a card that can be pressed, the rules of the announcements) is the rust of
 * its headings (#933C27). The board, the buttons, the announcements and the game over all read them: nothing else in the game holds a colour but the two teams' (`lib/teams.ts`). No font is named here: the lettering is the platform's until the owner
 * uploads the booklet's fonts to the game's settings (Romance Fatal Serif for the titles and the figures, Adobe Caslon Pro for the text), so the page asks no font service for anything.
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#121311",
    foreground: "#FFFFFF",
    accent: "#933C27",
    surface: "#233040",
    surfaceDark: "#121311",
  },
}
