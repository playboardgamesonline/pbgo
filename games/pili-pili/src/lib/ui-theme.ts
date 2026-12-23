import type { UiTheme } from "@pbgo/core/lib/binding"

/**
 * Look of the shared in-game UI for Pili Pili, all of it from the game's settings: no colour of its own, every value points at a token of the theme set in the gamemaster (Visual), so changing the theme changes the announcements, the avatars and the end-of-game
 * panel with it. A light game of bets and tricks, played at a steady pace: calm motion (fades and short slides, no confetti; reduced motion still wins) and round avatars, as every other live game has them (the owner's word on 2026-12-17).
 */
export const UI_THEME: UiTheme = {
  motion: "calm",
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
  // The light of a card is the ink's, not the chili red of the accent: red light round black-edged cards is lost on the charcoal table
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
