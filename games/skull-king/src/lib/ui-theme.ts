import type { UiTheme } from "@pbgo/core/lib/binding"

/**
 * Look of the shared in-game UI for Skull King, all of it from the game's settings: no colour of its own, every value points at a token of the theme set in the gamemaster (Visual), so changing the theme changes the announcements, the avatars and the end-of-game
 * panel with it. A game of tricks played at a steady pace: calm motion (fades and short slides, no confetti; reduced motion still wins) and round avatars, as round as the gold badges in the corners of the faces.
 */
export const UI_THEME: UiTheme = {
  motion: "calm",
  lettering: { display: '"Skull King Title", "EB Garamond Variable"', body: '"EB Garamond Variable"' },
  announcement: {
    font: "var(--font-title)",
    color: "var(--foreground)",
    outline: null,
    shadow: "var(--background)",
    veil: "var(--background)",
    rule: "var(--accent-game)",
  },
  seat: {
    shape: "disc",
    ring: "var(--accent-game)",
    font: "var(--font-title)",
  },
  gameOver: {
    surface: "color-mix(in oklab, var(--surface) 62%, black)",
    border: "color-mix(in oklab, var(--foreground) 16%, transparent)",
    ink: "var(--foreground)",
    accent: "var(--accent-game)",
    frame: "var(--foreground)",
  },
}
