import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/** The game for @pbgo/core, shared by the server and the client: engine, site constants, skin, in-game UI theme and sounds. The board is `Game` of `ui.tsx`, loaded on demand. */
export { GAME } from "@secret-hitler/engine/template-demo"
export * from "./lib/site"
export { DEFAULT_SKIN } from "./lib/skin"
export { UI_THEME } from "./lib/ui-theme"
export { SOUNDS } from "./lib/sounds"

/**
 * Colors of the game until they are set in /gamemaster/<slug>. The board, the buttons, the announcements and the game over all read them: nothing else in the game holds a colour.
 * template-look: these are the template's placeholders, a calm dark teal. A game takes them from its BOX: `surface` is the colour of the box front itself at about 72 % of its lightness and saturation (the owner
 * found the exact box colours "too light and fizzy", 2026-12-15), `surfaceDark` and `background` a deep colour of its art, `foreground` the white of its rulebook, `accent` a warm colour of its faces, each the measured
 * pixel of a file it names (`docs/engine/04-build-a-game/11-what-every-game-does.md`); `pnpm check:game <slug> --stage board` fails while this line is here. No font is named: the fonts are the publisher's, uploaded
 * to the game's settings, so the page asks no font service for anything.
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#0b1a1d",
    foreground: "#f4f6f5",
    accent: "#f2b84b",
    surface: "#1f6b6b",
    surfaceDark: "#0b1a1d",
  },
}
