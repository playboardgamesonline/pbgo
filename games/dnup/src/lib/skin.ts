import type { SettingsDefaults } from "@pbgo/core/lib/binding"

/**
 * Colors of the game until they are set in /gamemaster/dnup (Visual): the owner's notes on the brand (`_ASSETS/catalog/games/dnup/brand/brand.md`), read from dnup.game and the box, never picked by eye. The screen behind the HUD and the middle of the
 * table are the site's dark background (#191717, the `background_color` of its manifest and the ground of its favicon), the edge of the table the black of the box (#0A0003), the text over them the white of the logo and of the numerals of the cards
 * (#FFFFFF) and the accent (a card that can be chosen, the pads, the glow of the Play Area of the turn, the rules of the announcements, the letter tokens) the brand green of the logo, the box and the site (#00DC00). The board, the buttons, the
 * announcements and the game over all read them: nothing else in the game holds a colour. No seat colour is named here: the notes name the colours of the numerals of the cards (pink, orange, yellow, blue, green, violet) without their values, so the
 * seats keep the platform's until the owner sets them in Gamemaster › Interface. No font is named either: the lettering is the platform's until the owner uploads the site's fonts to the game's settings (alternate-gothic-atf for the display, Inter for
 * the text), so the page asks no font service for anything.
 */
export const SETTINGS_DEFAULTS: SettingsDefaults = {
  theme: {
    background: "#191717",
    foreground: "#FFFFFF",
    accent: "#00DC00",
    surface: "#191717",
    surfaceDark: "#0A0003",
  },
}
