import type { UiTheme } from "@pbgo/core/lib/binding"

/**
 * Look of the shared in-game UI, the one every game of the platform has: no colour of its own, every value points at a token of the theme set in the gamemaster (Visual) and defaulted in `SETTINGS_DEFAULTS`
 * (`src/index.ts`), so changing the theme changes the announcements, the avatars and the end-of-game panel with it. Calm motion (reduced motion still wins), round avatars (the owner's: avatars are round in every
 * game), the end-of-game card of every game. A game changes a value here only when the owner asks for it.
 */
export const UI_THEME: UiTheme = {
  motion: "calm",
  lettering: { display: '"The Mind Accents", "Overpass Variable"', body: '"Overpass Variable"' },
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
