// The words of Pili Pili's board, plain data and the Studio kit's `fill` (a module with no import, which Node resolves as the browser does): read by the board (through the catalog), by the seed of the `texts`
// document (`content/data/texts.ts`) and by the Studio's Board tab (`apps/studio/schemaTypes/texts.ts`), which `board-words.test.ts` of each keeps equal to this list.

/**
 * The fields of the "Board" tab of the `texts` document in Sanity, under the same names: the start of the game, the round and the Pilis that end the game for the ticker, a player's Pilis and bet on their plate and
 * what a round gave them, the name of the Joker on its stand-in, the windows of a bet and of the Joker's value, what the ticker reads out to a screen reader (never drawn: the banner writes no instruction), the
 * names a screen reader gives the cards and the places that can be pressed, the moments of information (what another player did to the viewer), and one sentence for each event of the log, for the history of the
 * ticker. Every one is written in Sanity, in every language that has it; a word it does not have in the language asked reads in English, and one that English does not have either reads `[missing: <key>]`.
 */
export const WORD_FIELDS = [
  "start",
  "roundNumber",
  "pilisLimit",
  "pilis",
  "betStatus",
  "roundPilis",
  "joker",
  "bet",
  "betTitle",
  "betDescription",
  "jokerTitle",
  "jokerDescription",
  "play",
  "promptBet",
  "promptPlay",
  "promptPass",
  "promptPartner",
  "promptPick",
  "promptGive",
  "cardName",
  "playNamed",
  "playHere",
  "givePlayer",
  "pickPlayer",
  "momentPassed",
  "momentPicked",
  "momentSwapped",
  "momentPartner",
  "eventRound",
  "eventRoundPlain",
  "eventHidden",
  "eventBet",
  "eventPassed",
  "eventDrawn",
  "eventChose",
  "eventPartner",
  "eventPlay",
  "eventPlayJoker",
  "eventTrick",
  "eventHot",
  "eventSwap",
  "eventSwapped",
  "eventScored",
  "eventOver",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

/** A word with its placeholders filled in, and what it takes: the Studio kit's, the one function that the board and the Node-only content project of the game both read */
export { fill, type Values } from "@pbgo/studio-kit/fill"
