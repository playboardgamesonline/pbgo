import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/**
 * The game for @pbgo/core, shared by the server and the client: the engine (`GAME`), the site constants, the look of the in-game UI and the sounds. The board is `Game` of `ui.tsx`, loaded on demand.
 */
export { GAME } from "@hanabi/engine"
export * from "./lib/site"
export { SOUNDS } from "./lib/sounds"
export { UI_THEME } from "./lib/ui-theme"

/**
 * Colors of the game until they are set in /gamemaster/<slug>: the buttons, the announcements, the chat, the windows and the game over all read them. The three grounds are the blue of the table (the cloth of `scene.tsx`), so that nothing laid over it is of another
 * colour: `surface` a lighter one, for the panels; `surfaceDark` the dark one, for the chat, the fields and the veil; `background` the same, the screen behind the HUD, the halo of the words laid on the table and the edge of the clue tokens. The two others are colours of
 * the owner's material (`_ASSETS/catalog/games/hanabi`): `foreground` the white of the white cards and of the logo (`#FFFFFF`), and `accent` the light blue every pictogram is printed in (`#C4DBEE`, the 30 face and pictogram files), the one colour of a face that is
 * no colour of the game: what can be pressed glows in it and never in the colour of a firework.
 * No font is named: the material holds none, so the lettering is the platform's until the owner uploads one to the game's settings.
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#0a1530",
    foreground: "#ffffff",
    accent: "#c4dbee",
    surface: "#15264f",
    surfaceDark: "#0a1530",
  },
}
