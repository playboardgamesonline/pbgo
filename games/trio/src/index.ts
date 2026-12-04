import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/**
 * The game for @pbgo/core, shared by the server and the client: the engine (`GAME`), the site constants, the skin, the look of the in-game UI and the sounds. The board is `Game` of `ui.tsx`, loaded on demand.
 */
export { GAME } from "@trio/engine"
export * from "./lib/site"
export { DEFAULT_SKIN } from "./lib/skin"
export { SOUNDS } from "./lib/sounds"
export { UI_THEME } from "./lib/ui-theme"

/**
 * Colors of the game until they are set in /gamemaster/<slug>: the board, the buttons, the announcements and the game over all read them, and nothing else in the game holds a colour. Each is the most common pixel of one of the owner's files
 * (`_ASSETS/catalog/games/trio`), never one picked by eye: `background` and `surfaceDark` the black of the box (`ressources/Trio/HD/Trio_face_HD.jpg`, also the black of the back of the cards), the screen behind the HUD and the table beyond its pool of light;
 * `surface` the grey of the papel picado of the back of the cards (`cards/cartes_verso.png`), the middle of the table (taken toward black by the board, which the owner wants dark) and the panels; `foreground` the white of the wordmark of the box; and `accent`
 * the yellow of its papel picado, the box's own colour, for what can be pressed and the rule of the announcements. No font is named: the rulebooks embed Mexica Black SC, Retrochips, Rodfat Two and Helvetica Neue, and no font file of Trio is in the owner's
 * folders, so the lettering is the platform's until the owner uploads one to the game's settings.
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#000000",
    foreground: "#ffffff",
    accent: "#fdea12",
    surface: "#54565a",
    surfaceDark: "#000000",
  },
}
