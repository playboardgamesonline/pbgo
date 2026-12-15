/**
 * The opening of a table: the one transition between the platform's start screen and the board (`BoardEntry`). The words of the screen go first, the black opens onto the table while the camera makes its entrance and the deal
 * begins, and the game's logo, which was at the middle of the screen, stays a moment longer and fades last, a little larger, so that the screen seems to open around it. Nothing is written over the table after it: the start of a game has
 * no band (the `start` announcement is not `shown`). Pure numbers, in seconds, read by the screen and its tests.
 */
export type Opening = {
  /** The title, the bar, the rows and the button leave */
  words: { delay: number; duration: number }
  /** The black of the screen opens onto the table */
  veil: { delay: number; duration: number }
  /** The game's logo holds, then fades as it grows to `scale` */
  mark: { delay: number; duration: number; scale: number }
}

/** What the debug panel tunes (TRANSITION tab, "Opening"): a frame of the screen reads it when the screen goes */
export type OpeningSettings = {
  /** The screen opens onto the table; off, it is cut at once */
  open: boolean
  wordsDuration: number
  veilDelay: number
  veilDuration: number
  /** The logo stays a moment after the words; off, it goes with them */
  logo: boolean
  logoDelay: number
  logoDuration: number
  logoScale: number
}

export const OPENING_DEFAULTS: OpeningSettings = {
  open: true,
  wordsDuration: 0.25,
  veilDelay: 0.35,
  veilDuration: 1.2,
  logo: true,
  logoDelay: 0.6,
  logoDuration: 1,
  logoScale: 1.08,
}

/** The settings the screen reads: the defaults, and what the debug panel moved */
export const OPENING_SETTINGS: OpeningSettings = { ...OPENING_DEFAULTS }

/** The opening that settings make: cut at once when it does not open, the logo going with the words when it does not stay */
export function openingOf(s: OpeningSettings = OPENING_SETTINGS): Opening {
  if (!s.open) return { words: { delay: 0, duration: 0 }, veil: { delay: 0, duration: 0 }, mark: { delay: 0, duration: 0, scale: 1 } }
  const words = { delay: 0, duration: s.wordsDuration }
  return {
    words,
    veil: { delay: s.veilDelay, duration: s.veilDuration },
    mark: s.logo ? { delay: s.logoDelay, duration: s.logoDuration, scale: s.logoScale } : { ...words, scale: 1 },
  }
}

/** The opening of the defaults */
export const OPENING: Opening = openingOf(OPENING_DEFAULTS)

/** Seconds from the press that lifts the screen to the moment nothing of it is left */
export function openingLength(o: Opening = openingOf()): number {
  return Math.max(o.words.delay + o.words.duration, o.veil.delay + o.veil.duration, o.mark.delay + o.mark.duration)
}
