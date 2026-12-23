// The words of Skull King's board, plain data and the Studio kit's `fill` (a module with no import, which Node resolves as the browser does): read by the board (through the catalog), and by the tests that keep it equal to the Studio's `texts` and to the seed.

/**
 * The fields of the "Board" tab of the `texts` document in Sanity, under the same names: the announcements that are the game's own (the start, a round, the bids shown with the booklet's "Yo-ho-ho!"), the round for the ticker, what the ticker says to do (bid,
 * change a bid, play a card, follow the lead suit), a player's bid (spoken), the tricks they took over their bid and the points of a round on their plate, the window of the Tigress, the spoken names of a number to bid and of a card to play, the name of Graybeard's ghost, and one sentence for each event of
 * the log, for the history of the ticker. Every one is written in Sanity, in every language that has it; a word it does not have in the language asked reads in English, and one that English does not have either reads `[missing: <key>]`.
 */
export const WORD_FIELDS = [
  "start",
  "roundNumber",
  "extraRound",
  "bidsShown",
  "roundOf",
  "bidPick",
  "bidChange",
  "playCard",
  "followSuit",
  "bidStatus",
  "tricksStatus",
  "roundPoints",
  "tigressHint",
  "asPirate",
  "asEscape",
  "bidNumber",
  "playNamed",
  "cardName",
  "ghost",
  "eventRound",
  "eventBid",
  "eventBidHidden",
  "eventBids",
  "eventPlay",
  "eventTigressPirate",
  "eventTigressEscape",
  "eventGhostPlay",
  "eventTrick",
  "eventGhostTrick",
  "eventScored",
  "eventTie",
  "eventOver",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

/** A word with its placeholders filled in, and what it takes: the Studio kit's, the one function that the board and the Node-only content project of the game both read */
export { fill, type Values } from "@pbgo/studio-kit/fill"
