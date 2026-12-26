// The words of the Rami board, plain data: read by the board (through the catalog), and by the tests that keep them equal to the Studio's `texts` and to the seed.

/**
 * The fields of the Board tab of the `texts` document in Sanity, under the same names (`BOARD_WORD_TITLES` of the Studio). Every one is written in Sanity in every language; a word it does not have in the
 * language asked reads in English, and one that English does not have either reads `[missing: <key>]`.
 */
export const WORD_FIELDS = [
  "start",
  "toPoints",
  "roundNumber",
  "dealer",
  "opened",
  "stockCount",
  "drawCard",
  "playTurn",
  "drawStock",
  "drawDiscard",
  "meldHere",
  "layOffHere",
  "discardHere",
  "pickNamed",
  "cardName",
  "jack",
  "queen",
  "king",
  "ace",
  "joker",
  "clubs",
  "diamonds",
  "spades",
  "hearts",
  "opening",
  "wentOut",
  "roundOver",
  "eventRound",
  "eventDrawStock",
  "eventDrawDiscard",
  "eventMeld",
  "eventOpening",
  "eventLayOff",
  "eventJoker",
  "eventDiscard",
  "eventReshuffle",
  "eventOut",
  "eventScored",
  "stockOut",
  "eventStockOut",
  "momentJoker",
  "momentLaid",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

/** A word with its placeholders filled in, and what it takes: the Studio kit's, the one function that the board and the content of the game both read */
export { fill, type Values } from "@pbgo/studio-kit/fill"
