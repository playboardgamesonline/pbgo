// The words of The Crew's board, plain data and the Studio kit's `fill` (a module with no import, which Node resolves as the browser does): read by the board (through the catalog), and by the tests that keep it equal to the Studio's `texts` and to the seed.

/**
 * The fields of the board's tabs of the `texts` document in Sanity, under the same names: the mission and the attempt for the ticker, JARVIS's name and the commander's word on the plates, the spoken names of a card, of a rocket and of a task card (Board); what
 * the ticker says to do at each step, the buttons beside the hand and what a screen reader says of what can be pressed (Board · turns). Every one is written in Sanity, in every language that has it; a word it does not have in the language asked reads in English, and
 * one that English does not have either reads `[missing: <key>]`.
 */
export const WORD_FIELDS = [
  "missionStatus",
  "jarvis",
  "commander",
  "cardName",
  "rocketName",
  "taskName",
  "promptSeat",
  "promptTokensSwap",
  "promptTokensShift",
  "promptTokenTarget",
  "promptTake",
  "promptTakeJarvis",
  "promptAnswer",
  "promptAnswerJarvis",
  "promptPickDecision",
  "promptPickDistribution",
  "promptPickQuestion",
  "promptPickSilence",
  "promptDistress",
  "promptHandover",
  "promptHandoverTo",
  "promptRolesFirst",
  "promptRolesLast",
  "considerDistress",
  "considerDistressLeft",
  "considerDistressRight",
  "considerHandover",
  "considerRoles",
  "promptGive",
  "promptWindow",
  "promptLead",
  "promptLeadOrCommunicate",
  "promptFollow",
  "promptFollowRocket",
  "promptJarvis",
  "promptCommunicate",
  "seatAfterMe",
  "seatAfterPlayer",
  "answerYes",
  "answerNo",
  "answerWell",
  "answerIll",
  "distressSend",
  "distressLeft",
  "distressRight",
  "accept",
  "refuse",
  "communicate",
  "playInstead",
  "keepTokens",
  "noDistress",
  "noHandover",
  "nothingMore",
  "playNamed",
  "giveNamed",
  "communicateNamed",
  "takeNamed",
  "tokenNamed",
  "tokenOntoNamed",
  "handoverNamed",
  "pickNamed",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

/** A word with its placeholders filled in, and what it takes: the Studio kit's, the one function that the board and the Node-only content project of the game both read */
export { fill, type Values } from "@pbgo/studio-kit/fill"
