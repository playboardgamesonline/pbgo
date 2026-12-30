import type { UiTheme } from "@pbgo/core/lib/binding"

/**
 * Look of the shared in-game UI, the one every game of the platform has: no colour of its own, every value points at a token of the theme set in the gamemaster (Visual) and defaulted in `SETTINGS_DEFAULTS`
 * (`src/index.ts`), so changing the theme changes the announcements, the avatars and the end-of-game panel with it. Calm motion (reduced motion still wins), round avatars (the owner's: avatars are round in every
 * game), the end-of-game card of every game. A game changes a value here only when the owner asks for it.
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
  // a card that can be chosen shines enough to be seen on the dark table: the hand of a player is what is pressed to choose them, with no zone on the table (the owner, 2026-12-31)
  card: {
    interactive: { color: "accent", strength: 2.2 },
    hover: { color: "accent", strength: 2.2 },
  },
  gameOver: {
    surface: "color-mix(in oklab, var(--surface) 62%, black)",
    border: "color-mix(in oklab, var(--foreground) 16%, transparent)",
    ink: "var(--foreground)",
    accent: "var(--accent-game)",
    frame: "var(--foreground)",
  },
}
