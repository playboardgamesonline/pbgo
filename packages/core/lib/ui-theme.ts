import type { CSSProperties } from "react"
import type { CardColor, UiTheme } from "./binding"

/**
 * Resolvers of a game's `UI_THEME` (binding): each group of the theme over its defaults, field by field. Pure, so the shared
 * components, the painters of the tables and the specimens of the design docs all read a theme the same way.
 */

// A field a game leaves out (or sets to undefined) keeps its default
function over<T extends object>(defaults: T, theme: Partial<T> | undefined): T {
  const merged = { ...defaults }
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    const value = theme?.[key]
    if (value !== undefined) merged[key] = value as T[keyof T]
  }
  return merged
}

export type AnnouncementTheme = Required<NonNullable<UiTheme["announcement"]>>

/** What the announcements looked like before games could tune them: white letters with a thin gold outline, gold hairlines and stars, a black veil. */
export const DEFAULT_ANNOUNCEMENT_THEME: AnnouncementTheme = {
  font: "var(--font-accent, var(--font-title))",
  color: "#ffffff",
  outline: "#f2b705",
  shadow: "#000000",
  veil: "#000000",
  rule: "#f5c542",
  confetti: { color: "#ffd35c", shape: "star" },
}

/** The announcements' look: `UI_THEME.announcement` of the game over the defaults. `null` (outline, rule, confetti) switches the part off. */
export function announcementTheme(theme?: UiTheme["announcement"]): AnnouncementTheme {
  const merged = over(DEFAULT_ANNOUNCEMENT_THEME, theme)
  return { ...merged, confetti: merged.confetti && { ...merged.confetti } }
}

export type SeatTheme = Required<NonNullable<UiTheme["seat"]>>

export const DEFAULT_SEAT_THEME: SeatTheme = {
  shape: "disc",
  ring: "rgb(255 255 255 / 0.45)",
  font: "var(--font-title)",
  name: "seat",
}

/** The seat label's look: `UI_THEME.seat` of the game over the defaults. */
export const seatTheme = (theme?: UiTheme["seat"]): SeatTheme => over(DEFAULT_SEAT_THEME, theme)

export type CardBloom = { color: CardColor; strength: number }
export type CardTheme = { interactive: CardBloom; hover: CardBloom; pressed: CardBloom; selected: CardBloom }

/** The bloom of a card in each state that has one: the accent of the game's theme, and the text colour for a card that is picked, so it differs from one that can be. */
export const DEFAULT_CARD_THEME: CardTheme = {
  interactive: { color: "accent", strength: 1 },
  hover: { color: "accent", strength: 1 },
  pressed: { color: "accent", strength: 1 },
  selected: { color: "foreground", strength: 1 },
}

/** The cards' look: `UI_THEME.card` of the game over the defaults, state by state and field by field. */
export const cardTheme = (theme?: UiTheme["card"]): CardTheme => ({
  interactive: over(DEFAULT_CARD_THEME.interactive, theme?.interactive),
  hover: over(DEFAULT_CARD_THEME.hover, theme?.hover),
  pressed: over(DEFAULT_CARD_THEME.pressed, theme?.pressed),
  selected: over(DEFAULT_CARD_THEME.selected, theme?.selected),
})

export type ButtonTheme = { primary: CardColor; neutral: CardColor }

/** The tones of the buttons on the table: the accent of the game's theme for the action that goes on, its text colour for the quieter ones. */
export const DEFAULT_BUTTON_THEME: ButtonTheme = { primary: "accent", neutral: "foreground" }

/** The buttons' tones: `UI_THEME.button` of the game over the defaults. */
export const buttonTheme = (theme?: UiTheme["button"]): ButtonTheme => over(DEFAULT_BUTTON_THEME, theme)

export type GameOverTheme = Required<NonNullable<UiTheme["gameOver"]>>

/** What the game over looked like before games could tune it: the skin's surface with a faint line of its ink, rounded corners, a cream polaroid. */
export const DEFAULT_GAME_OVER_THEME: GameOverTheme = {
  surface: "color-mix(in oklab, var(--surface) 62%, black)",
  border: "color-mix(in oklab, var(--foreground) 16%, transparent)",
  radius: "2rem",
  ink: "var(--foreground)",
  accent: "var(--accent-game)",
  frame: "#f3ecd6",
}

/** The game over's look: `UI_THEME.gameOver` of the game over the defaults. */
export const gameOverTheme = (theme?: UiTheme["gameOver"]): GameOverTheme => over(DEFAULT_GAME_OVER_THEME, theme)

/**
 * Inline style of the game-over panel: the theme as CSS, plus the two variables its parts read, `--go-accent` (crown, winner's
 * points) and `--go-frame` (polaroid). The panel and the specimens of the design docs both set it, so a game's value never lands on `:root`.
 */
export function gameOverStyle(theme: GameOverTheme): CSSProperties {
  return {
    background: theme.surface,
    borderColor: theme.border,
    borderRadius: theme.radius,
    color: theme.ink,
    "--go-accent": theme.accent,
    "--go-frame": theme.frame,
  } as CSSProperties
}
