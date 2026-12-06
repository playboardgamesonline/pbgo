/** The game for @pbgo/core, shared by the server and the client: the engine (`GAME`), the site constants, the skin and the default colours, the look of the in-game UI and the sounds. The board is `Game` of `ui.tsx`, loaded on demand. */
export { GAME } from "@flip-7-vengeance/engine"
export * from "./lib/site"
export { DEFAULT_SKIN, SETTINGS_DEFAULTS } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"
export { SOUNDS } from "./lib/sounds"
