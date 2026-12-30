/**
 * The opening of a table: the one transition between the platform's start screen and the board (`BoardEntry`). The words of the screen and the game's logo go first and together, the words fading where they are
 * and the logo sliding up as it fades, then the black opens onto the table while the camera makes its entrance and the deal begins: nothing of the screen is left over the table. Nothing is written over the table after it: the start of a game has
 * no band (the `start` announcement is not `shown`). Pure numbers, in seconds, read by the screen and its tests.
 */
export type Opening = {
  /** The title, the bar, the rows and the button leave */
  words: { delay: number; duration: number }
  /** The black of the screen opens onto the table */
  veil: { delay: number; duration: number }
  /** The game's logo leaves with the words, up by `rise` (a share of the window's height) as it fades */
  mark: { delay: number; duration: number; rise: number }
}

/** What the debug panel tunes (TRANSITION tab, "Opening"): a frame of the screen reads it when the screen goes */
export type OpeningSettings = {
  /** The screen opens onto the table; off, it is cut at once */
  open: boolean
  wordsDuration: number
  veilDelay: number
  veilDuration: number
  logoDuration: number
  logoRise: number
}

export const OPENING_DEFAULTS: OpeningSettings = {
  open: true,
  wordsDuration: 0.25,
  veilDelay: 0.35,
  veilDuration: 1.2,
  logoDuration: 0.35,
  logoRise: 0.2,
}

/** The settings the screen reads: the defaults, and what the debug panel moved */
export const OPENING_SETTINGS: OpeningSettings = { ...OPENING_DEFAULTS }

/** The opening that settings make: cut at once when it does not open */
export function openingOf(s: OpeningSettings = OPENING_SETTINGS): Opening {
  if (!s.open) return { words: { delay: 0, duration: 0 }, veil: { delay: 0, duration: 0 }, mark: { delay: 0, duration: 0, rise: 0 } }
  return {
    words: { delay: 0, duration: s.wordsDuration },
    veil: { delay: s.veilDelay, duration: s.veilDuration },
    mark: { delay: 0, duration: s.logoDuration, rise: s.logoRise },
  }
}

/** The opening of the defaults */
export const OPENING: Opening = openingOf(OPENING_DEFAULTS)

/** Seconds from the press that lifts the screen to the moment nothing of it is left */
export function openingLength(o: Opening = openingOf()): number {
  return Math.max(o.words.delay + o.words.duration, o.veil.delay + o.veil.duration, o.mark.delay + o.mark.duration)
}
