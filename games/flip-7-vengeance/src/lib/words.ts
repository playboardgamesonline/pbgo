// The words of the board, plain data and the Studio kit's `fill` (a module with no import, which Node resolves as the browser does): read by the board once it exists (through its catalog, as Flip 7's is), and by the tests that keep it equal to the Studio's `texts` and to the seed.

/**
 * The fields of the "Board" tab of the `texts` document in Sanity, under the same names: Flip 7's words that this game keeps, the buttons (`hit`, `stay`, `deal`), the accessible name of a player's area (`targetPlayer`), the round and the score to reach,
 * the status of a player, the two announcements that are the game's own and the sentences of the history. Flip 7's six words of the Freeze, the Flip Three and the Second Chance are left out, and the new cards get theirs with the board. Every one is
 * written in Sanity, in every language; a word it does not have reads `[missing: <key>]`.
 */
export const WORD_FIELDS = [
  "hit",
  "stay",
  "deal",
  "targetPlayer",
  "round",
  "firstTo",
  "busted",
  "stayed",
  "start",
  "flip7",
  "eventRound",
  "eventDeal",
  "eventHit",
  "eventFlip",
  "eventStay",
  "eventBust",
  "eventPlay",
  "eventDiscarded",
  "eventReshuffle",
  "eventFlip7",
  "eventEnd",
  "eventOver",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

/** A word with its placeholders filled in, and what it takes: the Studio kit's, the one function that the board and the Node-only content project of the game both read */
export { fill, type Values } from "@pbgo/studio-kit/fill"
