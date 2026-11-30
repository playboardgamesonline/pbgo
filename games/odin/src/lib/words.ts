// The words of Odin's board, plain data and the Studio kit's `fill` (a module with no import, which Node resolves as the browser does): read by the board (through the catalog), and by the tests that keep it equal to the Studio's `texts` and to the seed.

/**
 * The fields of the "Board" tab of the `texts` document in Sanity, under the same names: the announcement that is the game's own, the hand and the points that end the game for the ticker, the colours out at two players, the status of a player on their
 * plate, what the ticker says to do (pick the cards, press the middle, the card to take back, why the cards picked cannot be played yet), the two buttons, the spoken names of a card, of what pressing it does and of the middle of the table, and one sentence for each event of the log, for the history of the ticker. Every one is written in Sanity, in every language that has it; a word it does not have in the language asked reads in English, and one that English does not have either reads `[missing: <key>]`.
 */
export const WORD_FIELDS = [
  "start",
  "dealNumber",
  "target",
  "colorsOut",
  "passed",
  "dealPoints",
  "dealEnded",
  "pickLead",
  "pickLeadWhole",
  "leadWhole",
  "playLead",
  "pickFollow",
  "cannotPlay",
  "wrongCount",
  "tooLow",
  "takeOne",
  "takeChoose",
  "playLast",
  "pass",
  "deal",
  "cardName",
  "pickCard",
  "takeBack",
  "playHere",
  "eventOut",
  "eventDeal",
  "eventLead",
  "eventPlay",
  "eventPlayLast",
  "eventPass",
  "eventCleared",
  "eventEnd",
  "eventOver",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

/** A word with its placeholders filled in, and what it takes: the Studio kit's, the one function that the board and the Node-only content project of the game both read */
export { fill, type Values } from "@pbgo/studio-kit/fill"
