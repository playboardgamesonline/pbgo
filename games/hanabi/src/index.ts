import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/**
 * The game for @pbgo/core, shared by the server and the client: the engine (`GAME`), the site constants, the look of the in-game UI and the sounds. The board is `Game` of `ui.tsx`, loaded on demand.
 */
export { GAME } from "@hanabi/engine"
export * from "./lib/site"
export { SOUNDS } from "./lib/sounds"
export { UI_THEME } from "./lib/ui-theme"

/**
 * Colors of the game until they are set in /gamemaster/<slug>: the board, the buttons, the announcements and the game over all read them, and nothing else in the game holds a colour. Each is a colour of the owner's material
 * (`_ASSETS/catalog/games/hanabi`), never one picked by eye: `background` is the night every face is printed on (`#271C46`, the 35 card files), `surfaceDark` the edge of the two game mats (`#251B37`, `BACKGROUND_HANABI*.svg`) and
 * everything beyond the table, `surface` the same mats a quarter of the way in from their edge (`#2F2C54`, the middle of the pool of light the cards lie on), `foreground` the white of the white cards and of the logo (`#FFFFFF`), and
 * `accent` the light blue every pictogram is printed in (`#C4DBEE`, the 30 face and pictogram files), the one colour of a face that is no colour of the game: what can be pressed glows in it and never in the colour of a firework.
 * No font is named: the material holds none, so the lettering is the platform's until the owner uploads one to the game's settings.
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#271c46",
    foreground: "#ffffff",
    accent: "#c4dbee",
    surface: "#2f2c54",
    surfaceDark: "#251b37",
  },
}
