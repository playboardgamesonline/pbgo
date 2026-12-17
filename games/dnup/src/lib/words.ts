// The words of dnup's board, plain data and the Studio kit's `fill` (a module with no import of the game, which Node resolves as the browser does): read by the board (through the catalog), and by the tests that keep it equal to the Studio's `texts` and to the seed.

/**
 * The fields of the "Board" tab of the `texts` document in Sanity, under the same names, each one taken from the four rulebooks (`content/data/texts.ts` says where): the words on the four controls of a turn and on the pad that deals, what the ticker says under
 * whose turn it is (the round, what wins, the Play Area of the turn at two players, what to do), the subtitle of the first announcement, the accessible names of what is pressed, the score of the winner, and one sentence for each event of the log, for the history
 * of the ticker. Every one is written in Sanity, in every language that has it; a word it does not have in the language asked reads in English, and one that English does not have either reads `[missing: <key>]`.
 */
export const WORD_FIELDS = [
  "play",
  "add",
  "take",
  "rotate",
  "round",
  "tokensToWin",
  "roundsToWin",
  "playArea",
  "goal",
  "prompt",
  "card",
  "addTo",
  "takeFrom",
  "tokens",
  "eventRound",
  "eventDiscard",
  "eventPlay",
  "eventAdd",
  "eventTake",
  "eventRotate",
  "eventBack",
  "eventBeaten",
  "eventFirst",
  "eventSecond",
  "eventRoundWon",
  "eventEnd",
  "eventOver",
  "momentAdd",
  "momentTake",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

/** A word with its placeholders filled in, and what it takes: the Studio kit's, the one function that the board and the Node-only content project of the game both read */
export { fill, type Values } from "@pbgo/studio-kit/fill"
