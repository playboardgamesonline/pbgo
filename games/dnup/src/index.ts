/**
 * The game for @pbgo/core, shared by the server and the client: the engine (`GAME`), the site constants, the colours of the game until the gamemaster sets them and the look of the in-game UI. The board is `Game` of `ui.tsx`, loaded on demand. No sound
 * is declared: the game is silent until the owner asks for its sounds.
 */
export { GAME } from "@dnup/engine"
export * from "./lib/site"
export { SETTINGS_DEFAULTS } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"
