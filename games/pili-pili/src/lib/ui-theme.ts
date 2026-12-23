import type { UiTheme } from "@pbgo/core/lib/binding"

/**
 * Look of the shared in-game UI for the template: paper & ink. A printed card on a dark table: warm paper for the letters, ink for the lines and the text on paper, one vermilion for the accents. Square stamps for the seats, serif
 * type from the skin (`styles.css`), calm motion (fades and short slides, no confetti).
 *
 * It is the second universe next to Courtisans' banquet (`games/courtisans/src/lib/ui-theme.ts`): same components and logic, other
 * values. A new game copies this file and changes the values. The table itself (colors and fonts) is the skin, `skin.ts`.
 */
const PAPER = "#f3ead7"
const INK = "#17140f"
/** The accent on the dark table */
const VERMILION = "#e5543a"

export const UI_THEME: UiTheme = {
  motion: "calm",
  announcement: {
    font: "var(--font-title)",
    color: PAPER,
    outline: null,
    shadow: INK,
    veil: INK,
    rule: VERMILION,
    confetti: null,
  },
  seat: {
    shape: "square",
    ring: "rgb(243 234 215 / 0.6)",
    font: "var(--font-title)",
    name: "ink",
  },
  // The card lies on a picture of the dark table: its text is the paper of the game, its accent the vermilion of the table
  gameOver: {
    ink: PAPER,
    accent: VERMILION,
  },
}
