// The words of the board, plain data and the Studio kit's `fill` (a module with no import, which Node resolves as the browser does): read by the board (through its catalog, as Flip 7's is), and by the tests that keep it equal to the Studio's `texts` and to the seed.

/**
 * The fields of the "Board" tab of the `texts` document in Sanity, under the same names: the word over the draw pile and the word of the button beside the hand (`hit`, `stay`), the accessible name of a player's area (`targetPlayer`), what the
 * viewer is told in the ticker when a card asks them to choose (`targetCard`, `prompt…`), the accessible names of the cards that can be chosen (`stealCard`, `swapCard`, `discardCard`), the round and the score to reach, the status of a player, the
 * two announcements that are the game's own and the sentences of the history. Flip 7's words that this game keeps are first, under Flip 7's names (its Deal is gone: the clock of the break deals the next round), then the words of this game's own cards.
 * Every one is written in Sanity, in every language; a word it does not have reads `[missing: <key>]`.
 */
export const WORD_FIELDS = [
  "hit",
  "stay",
  "targetPlayer",
  "targetCard",
  "promptMustHit",
  "promptSteal",
  "promptSwap",
  "promptSwapSecond",
  "promptDiscard",
  "stealCard",
  "swapCard",
  "discardCard",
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
  "eventMore",
  "eventStay",
  "eventBust",
  "eventPlay",
  "eventKeep",
  "eventSteal",
  "eventSwap",
  "eventRemove",
  "eventUnlucky",
  "eventDiscarded",
  "eventReshuffle",
  "eventFlip7",
  "eventEnd",
  "eventOver",
  "momentPlay",
  "momentSteal",
  "momentSwap",
  "momentRemove",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

/** A word with its placeholders filled in, and what it takes: the Studio kit's, the one function that the board and the Node-only content project of the game both read */
export { fill, type Values } from "@pbgo/studio-kit/fill"
