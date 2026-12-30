// The words of the board of The Mind: plain data and the Studio kit's `fill`, read by the board (through the catalog), by the seed of the `texts` document (`content/data/board-words.ts`) and by the Studio's Board tab
// (`apps/studio/schemaTypes/texts.ts`), which the tests keep equal to this list.

/** The fields of the "Board" tab of the `texts` document in Sanity, under the same names. A word it does not have in the language asked reads in English, and one that English does not have either reads `[missing: <key>]` */
export const WORD_FIELDS = [
  "together",
  "raised",
  "focusing",
  "readyCount",
  "levelOf",
  "start",
  "level",
  "rewardStar",
  "rewardLife",
  "levelDone",
  "gainedStar",
  "gainedLife",
  "mistake",
  "mistakeLost",
  "starThrown",
  "starSubtitle",
  "stopped",
  "stoppedBy",
  "won",
  "lost",
  "cleared",
  "momentStar",
  "momentRefused",
  "ready",
  "play",
  "star",
  "starAgree",
  "starBack",
  "starNo",
  "promptReady",
  "promptPlay",
  "linePlayed",
  "lineMistake",
  "lineStopped",
  "lineStarAsked",
  "lineStarBack",
  "lineStarRefused",
  "lineStar",
  "lineCleared",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

export { fill } from "@pbgo/studio-kit/fill"
