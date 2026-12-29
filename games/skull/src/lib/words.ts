// The words of the board of Skull: plain data and the Studio kit's `fill`, read by the board (through the catalog), by the seed of the `texts` document (`content/data/board-words.ts`) and by the Studio's Board tab
// (`apps/studio/schemaTypes/texts.ts`), which the tests keep equal to this list.

/** The fields of the "Board" tab of the `texts` document in Sanity, under the same names. A word it does not have in the language asked reads in English, and one that English does not have either reads `[missing: <key>]` */
export const WORD_FIELDS = [
  "start",
  "round",
  "onTable",
  "yourTurn",
  "challenge",
  "challengeDetail",
  "won",
  "failed",
  "victory",
  "victoryChallenges",
  "victoryLast",
  "bid",
  "statusBid",
  "statusPassed",
  "statusOut",
  "pass",
  "yourMat",
  "flipOf",
  "starterIs",
  "loseDisc",
  "promptPlace",
  "promptTurn",
  "promptBid",
  "promptFlip",
  "promptDiscard",
  "promptStarter",
  "discFlower",
  "discSkull",
  "takenFlower",
  "takenSkull",
  "logRound",
  "logPlaced",
  "logBid",
  "logPassed",
  "logChallenge",
  "logFlipped",
  "logWon",
  "logFailed",
  "logFailedOwn",
  "logLost",
  "logLostKnown",
  "logOut",
  "logStarter",
  "logOver",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

export { fill } from "@pbgo/studio-kit/fill"
