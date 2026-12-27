// The words of the Tarot board, plain data: read by the board (through the catalog), and by the tests that keep them equal to the Studio's `texts` and to the seed.

/**
 * The fields of the Board tab of the `texts` document in Sanity, under the same names (`BOARD_WORD_TITLES` of the Studio). Every one is written in Sanity in every language; a word it does not have in the
 * language asked reads in English, and one that English does not have either reads `[missing: <key>]`.
 */
export const WORD_FIELDS = [
  "start",
  "toRounds",
  "roundNumber",
  "dealer",
  "bidTitle",
  "petite",
  "garde",
  "gardeSans",
  "gardeContre",
  "pass",
  "passed",
  "callTitle",
  "called",
  "taker",
  "partner",
  "contract",
  "partnerKnown",
  "redeal",
  "discard",
  "discardHere",
  "pickNamed",
  "playCard",
  "followSuit",
  "playHere",
  "playNamed",
  "cardName",
  "trumpName",
  "excuse",
  "ace",
  "jack",
  "knight",
  "queen",
  "king",
  "clubs",
  "diamonds",
  "spades",
  "hearts",
  "trumps",
  "made",
  "failed",
  "roundPoints",
  "petitAuBout",
  "eventRound",
  "eventBid",
  "eventPass",
  "eventRedeal",
  "eventCall",
  "eventDiscard",
  "eventPlay",
  "eventPartner",
  "eventTrick",
  "eventScored",
  "momentCut",
  "momentOver",
  "momentCalled",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

/** A word with its placeholders filled in, and what it takes: the Studio kit's, the one function that the board and the content of the game both read */
export { fill, type Values } from "@pbgo/studio-kit/fill"
