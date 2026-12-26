// The words of the Belote board, plain data: read by the board (through the catalog), and by the tests that keep them equal to the Studio's `texts` and to the seed.

/**
 * The fields of the Board tab of the `texts` document in Sanity, under the same names (`BOARD_WORD_TITLES` of the Studio). Every one is written in Sanity in every language; a word it does not have in the
 * language asked reads in English, and one that English does not have either reads `[missing: <key>]`.
 */
export const WORD_FIELDS = [
  "start",
  "toPoints",
  "roundNumber",
  "dealer",
  "bidFirst",
  "bidSecond",
  "take",
  "takeSuit",
  "pass",
  "passed",
  "taker",
  "trump",
  "contract",
  "redeal",
  "playCard",
  "followSuit",
  "playHere",
  "playNamed",
  "cardName",
  "jack",
  "queen",
  "king",
  "ace",
  "clubs",
  "diamonds",
  "spades",
  "hearts",
  "belote",
  "rebelote",
  "roundPoints",
  "made",
  "failed",
  "capot",
  "eventRound",
  "eventTake",
  "eventPass",
  "eventRedeal",
  "eventPlay",
  "eventBelote",
  "eventTrick",
  "eventScored",
  "momentCut",
  "momentOver",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

/** A word with its placeholders filled in, and what it takes: the Studio kit's, the one function that the board and the content of the game both read */
export { fill, type Values } from "@pbgo/studio-kit/fill"
