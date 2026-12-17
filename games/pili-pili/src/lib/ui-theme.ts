import type { UiTheme } from "@pbgo/core/lib/binding"

/**
 * Look of the shared in-game UI for Pili Pili: paper & ink. A printed card on a dark table: warm paper for the letters and the
 * end-of-game panel, ink for the lines and the text on paper, one vermilion for the accents. Round avatars, as every other live
 * game has them (the template's square stamps read as letter tiles, the owner's word on 2026-12-17), serif type from the skin
 * (`styles.css`), calm motion (fades and short slides, no confetti). The table itself (colors and fonts) is the skin, `skin.ts`.
 */
const PAPER = "#f3ead7"
const INK = "#17140f"
/** The accent on the dark table, and its deeper twin on paper (4.9:1 against ink, 5:1 against paper) */
const VERMILION = "#e5543a"
const VERMILION_ON_PAPER = "#b8321b"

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
    shape: "disc",
    ring: "rgb(243 234 215 / 0.6)",
    font: "var(--font-title)",
    name: "ink",
  },
  gameOver: {
    surface: `radial-gradient(120% 90% at 50% 0%, #f8f1e1 0%, ${PAPER} 55%, #eadfc4 100%)`,
    border: INK,
    radius: "0.25rem",
    ink: INK,
    accent: VERMILION_ON_PAPER,
    frame: "#fffdf6",
  },
}
