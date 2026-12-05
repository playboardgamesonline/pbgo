import type { UiTheme } from "@pbgo/core/lib/binding"

/**
 * Look of the shared in-game UI for TimeBomb, all of it from the game's settings: no colour of its own, every value points at a token of the theme set in the gamemaster (Visual), so changing the theme changes the announcements, the avatars and the
 * end-of-game panel with it. A game of talk and deduction: calm motion (fades and short slides, no confetti; reduced motion still wins), round avatars, and the cards that can be pressed lit in the text colour.
 */
export const UI_THEME: UiTheme = {
  motion: "calm",
  announcement: {
    font: "var(--font-title)",
    color: "var(--foreground)",
    outline: null,
    shadow: "var(--surface-dark)",
    veil: "var(--surface-dark)",
    rule: "var(--accent-game)",
  },
  seat: {
    shape: "disc",
    ring: "var(--foreground)",
    font: "var(--font-title)",
  },
  // A wire the holder of the wire cutters may cut glows in the white of the booklet's text on a dark ground (the settings' `foreground`): the rust of the accent is too dark to show as a light on the dark table. Pressed, it takes the accent
  card: {
    interactive: { color: "foreground", strength: 0.7 },
    hover: { color: "foreground", strength: 1.1 },
    pressed: { color: "accent", strength: 1.2 },
  },
  gameOver: {
    surface: "color-mix(in oklab, var(--surface) 62%, black)",
    border: "color-mix(in oklab, var(--foreground) 16%, transparent)",
    radius: "2rem",
    ink: "var(--foreground)",
    accent: "var(--accent-game)",
    frame: "var(--foreground)",
  },
}
