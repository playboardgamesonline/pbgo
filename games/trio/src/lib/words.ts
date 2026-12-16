// The words of Trio's board, plain data and the Studio kit's `fill` (a module with no import, which Node resolves as the browser does): read by the board (through the catalog), and by the tests that keep it equal to the Studio's `texts` and to the seed.

/**
 * The fields of the "Board" tab of the `texts` document in Sanity, under the same names: the announcement that is the game's own, the mode of the table and its goal for the ticker's status line, what the ticker says to do, the words over the two ends of a
 * hand (`lowest`, `highest`), what a screen reader says of a card that can be revealed, one sentence for each event of the log, for the history of the ticker, and the three goals a winner reaches, which the end announces. Every one is written in Sanity, in
 * every language that has it; a word it does not have in the language asked reads in English, and one that English does not have either reads `[missing: <key>]`.
 */
export const WORD_FIELDS = [
  "start",
  "modeSimple",
  "modeSpicy",
  "pickFirst",
  "pickSecond",
  "pickThird",
  "lowest",
  "highest",
  "revealPlace",
  "revealLowest",
  "revealHighest",
  "revealOwnLowest",
  "revealOwnHighest",
  "eventStart",
  "eventMiddle",
  "eventLowest",
  "eventHighest",
  "eventOwnLowest",
  "eventOwnHighest",
  "eventMiss",
  "eventTrio",
  "eventEnd",
  "goalTrios",
  "goalConnected",
  "goalSevens",
  "momentLowest",
  "momentHighest",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

/** A word with its placeholders filled in, and what it takes: the Studio kit's, the one function that the board and the Node-only content project of the game both read */
export { fill, type Values } from "@pbgo/studio-kit/fill"
