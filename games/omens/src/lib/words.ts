import type { CardKey } from "@omens/engine"

/**
 * The words of the board: the fields of the "Board" tab of the `texts` document in Sanity, under the same names. A word Sanity does not have in the language asked reads in English, and one that English does not have either reads `[missing: <key>]`.
 */
export const WORD_FIELDS = [
  "start",
  "target",
  "teamOf",
  "teamStar",
  "teamMoon",
  "teamDiamond",
  "round",
  "lower",
  "higher",
  "show",
  "ask",
  "deal",
  "play",
  "playBefore",
  "takeCard",
  "choose",
  "discardHere",
  "winsBout",
  "discarded",
  "roundWon",
  "thanksTo",
  "victory",
  "defeat",
  "yourTurn",
  "won",
  "lineRounds",
  "lineBouts",
  "lineShed",
  "momentShow",
  "momentGive",
  "momentAsk",
  "momentExchange",
  "momentWrath",
  "momentBetrayal",
  "momentDream",
  "promptPlay",
  "promptDreamAnswer",
  "promptLaw",
  "promptJealousy",
  "promptWrath",
  "promptBetrayal",
  "promptBetrayalGive",
  "promptSecret",
  "promptSecretShow",
  "promptAbsolute",
  "promptExchange",
  "promptLuck",
  "logTeams",
  "logRound",
  "logPlay",
  "logPlayBefore",
  "logIdle",
  "logLawLower",
  "logLawHigher",
  "logJealousy",
  "logWrath",
  "logBetrayal",
  "logPlaced",
  "logAskedShow",
  "logAskedAsk",
  "logShowed",
  "logShowedCard",
  "logExchange",
  "logExchanged",
  "logExchangedCards",
  "logBout",
  "logBoutOthers",
  "logLuck",
  "logWon",
  "logOver",
] as const

export type WordField = (typeof WORD_FIELDS)[number]
export type Vocabulary = Record<WordField, string>

/** What a card is called and what it does, from its `card` document */
export type CardWords = { name: string; text: string }

export type Words = Vocabulary & { cards: Record<CardKey, CardWords> }

/** The names of the teams, in the order of the symbols (`symbolOf`) */
export const teamNames = (words: Vocabulary) => [words.teamStar, words.teamMoon, words.teamDiamond] as const

/** What a card is called and what it does, for the visitor */
export const cardWords = (key: CardKey, words: Words): CardWords => words.cards[key]

/** A text with its `{name}` holes filled */
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (hole, name: string) => (name in values ? String(values[name]) : hole))
