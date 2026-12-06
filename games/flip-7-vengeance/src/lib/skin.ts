import type { SettingsDefaults } from "@pbgo/core/lib/binding"
import type { ThemeColors } from "@pbgo/core/lib/settings"
import type { GameSkinDefaults } from "@pbgo/core/lib/skin"

/**
 * The colours of the game until they are set in /gamemaster/flip-7-vengeance (Visual), each from the publisher's files (the owner's `_ASSETS/catalog/games/flip-7/_EXPANSIONS/flip-7-vengeance`), measured on their pixels:
 * - the table is the blue grain of the box's panel (`backgrounds/BACKGROUND_FLIP_7_VENGEANCE.png`), cyan in its middle (#5dbaca) and royal blue at its edges (#2d378c), each darkened as Flip 7's teal is, its hue and its saturation kept:
 *   `surface` the middle of the pool of light, `surfaceDark` its edge and beyond, `background` the screen behind the HUD;
 * - the ink is the cream of the logo's banner (`brand/LOGO_FLIP_7_VENGEANCE_EN.png`, #fef5d8) and the accent its yellow (#fcdb51), which the blooms of the cards that can be chosen and the word over the draw pile wear.
 */
const THEME: ThemeColors = { background: "#090b1b", foreground: "#fef5d8", accent: "#fcdb51", surface: "#19454d", surfaceDark: "#0f122e" }

/** Default settings (when the Sanity document "settings" is empty), replaced field by field by what is saved in the gamemaster (Visual). The board, the button beside the hand, the announcements and the game over all read them. */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: THEME,
}

/**
 * Default skin, replaced field by field by Sanity (`interface`): the player colours and the behaviour, never a text or an image. One colour for each of the 8 seats a table can have, the colours of the fan of cards of the logo and of its
 * banner (`brand/LOGO_FLIP_7_VENGEANCE_EN.png`): coral, light blue, lime, pink, teal, peach, mint and cream, light enough to be read on the dark blue table, and none of them the yellow of the accent.
 */
export const DEFAULT_SKIN: GameSkinDefaults = {
  playerColors: ["#ed6d5c", "#769fd2", "#d4d723", "#e94c64", "#50bbb6", "#f9c7ac", "#b6ddca", "#fef5d8"],
}
