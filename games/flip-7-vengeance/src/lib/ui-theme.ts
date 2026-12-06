import type { UiTheme } from "@pbgo/core/lib/binding"

/**
 * Look of the shared in-game UI, Flip 7's (`games/flip-7/src/lib/ui-theme.ts`), all of it from the game's settings: no colour of its own, every value points at a token of the theme set in the gamemaster (Visual), so changing the theme changes the
 * announcements, the avatars and the end-of-game panel with it. A game of luck and nerve, played fast: lively motion (confetti, springs and the emoji burst; reduced motion still wins) and round avatars. The button beside the hand (Stay) takes the
 * table's own tones, the accent and the ink of the theme, so this theme names none.
 */
export const UI_THEME: UiTheme = {
  motion: "lively",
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
    radius: "2rem",
    ink: "var(--foreground)",
    accent: "var(--accent-game)",
    frame: "var(--foreground)",
  },
}
