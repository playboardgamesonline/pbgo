import type { UiTheme } from "@pbgo/core/lib/binding"

/**
 * Look of the shared in-game UI for Trio, all of it from the game's settings: no colour of its own, every value points at a token of the theme set in the gamemaster (Visual), so changing the theme changes the announcements, the avatars and the end-of-game
 * panel with it. A game of remembering where the cards are, played at a steady pace: calm motion (fades and short slides, no confetti; reduced motion still wins) and round avatars. The announcements have the yellow of the papel picado of the box for their
 * rule, and the black of the box for their veil, as the box prints its white wordmark on black.
 */
export const UI_THEME: UiTheme = {
  motion: "calm",
  lettering: { display: '"Trio Title"', body: '"Inter Variable"' },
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
    ring: "var(--foreground)",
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
