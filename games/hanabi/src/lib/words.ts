// The words of Hanabi's board, plain data and the Studio kit's `fill` (a module with no import, which Node resolves as the browser does): read by the board (through the catalog), and by the tests that keep it equal to the Studio's `texts` and to the seed.

/**
 * The fields of the "Board" tab of the `texts` document in Sanity, under the same names: what the ticker says to do and its status line, the words over the objects of the table and on the controls of the foot of the screen, what a screen reader says of a
 * player's cards and of the viewer's own, the announcements that are the game's own, and one sentence for each event of the log, for the history of the ticker. Every one is written in Sanity, in every language that has it; a word it does not have in the
 * language asked reads in English, and one that English does not have either reads `[missing: <key>]`.
 */
export const WORD_FIELDS = [
  "yourMove",
  "noClueToken",
  "playOrDiscard",
  "playOnly",
  "tellTeammate",
  "moveOwnCard",
  "lastRoundStatus",
  "play",
  "discard",
  "give",
  "moveLeft",
  "moveRight",
  "shift",
  "unshift",
  "teammate",
  "yourCard",
  "start",
  "lastRound",
  "lastRoundDetail",
  "eventStart",
  "eventClue",
  "eventClueNone",
  "eventDiscard",
  "eventPlay",
  "eventMistake",
  "eventComplete",
  "eventBonus",
  "eventDraw",
  "eventLastRound",
  "endMistakes",
  "endFireworks",
  "endLastRound",
  "eventScore",
  "bonusTile",
  "eventTile",
  "eventTileLost",
  "eventRecycle",
  "eventReplay",
  "momentClue",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

/** A word with its placeholders filled in, and what it takes: the Studio kit's, the one function that the board and the Node-only content project of the game both read */
export { fill, type Values } from "@pbgo/studio-kit/fill"
