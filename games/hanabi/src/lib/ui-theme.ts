import type { UiTheme } from "@pbgo/core/lib/binding"

/**
 * Look of the shared in-game UI for Hanabi, all of it from the game's settings: no colour of its own, every value points at a token of the theme set in the gamemaster (Visual), so changing the theme changes the announcements, the avatars and the
 * end-of-game panel with it. A game of reading the others' cards and remembering what was said, played slowly: calm motion (fades and short slides, no confetti; reduced motion still wins) and round avatars. The announcements have no gold of their own:
 * their hairlines are the light blue of the pictograms (`accent`), their veil the night of the mats.
 */
export const UI_THEME: UiTheme = {
  motion: "calm",
  lettering: { display: '"Hanabi Title"', body: '"Nunito Sans Variable"' },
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
  gameOver: {
    surface: "color-mix(in oklab, var(--surface) 62%, black)",
    border: "color-mix(in oklab, var(--foreground) 16%, transparent)",
    ink: "var(--foreground)",
    accent: "var(--accent-game)",
    frame: "var(--foreground)",
  },
}
