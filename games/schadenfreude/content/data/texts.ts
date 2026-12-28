import { localeString, localeText, type SeedDoc } from "@pbgo/content-kit"
import { WORDS } from "./words.ts"

export const TEXTS_ID = "texts"

export const WORD_KEYS = Object.keys(WORDS.en) as (keyof typeof WORDS.en)[]

/** The `texts` document: the words of the board, the game's one refusal, the line of the score sheet and the sentence that crowns a winner. Translated for the game, since the booklet found is in English */
export const buildTexts = (): SeedDoc => ({
  _id: TEXTS_ID,
  _type: "texts",
  victoryPhrases: {
    _type: "localeStringList",
    en: ["Closest to 40 without going over: {pseudo} ({points} pts)"],
    fr: ["Au plus près de 40 sans dépasser : {pseudo} ({points} pts)"],
    es: ["Lo más cerca de 40 sin pasarse: {pseudo} ({points} pts)"],
    de: ["Am nächsten an 40, ohne darüber zu liegen: {pseudo} ({points} Pkt.)"],
  },
  errorMessages: [
    {
      _key: "MUST_FOLLOW",
      _type: "errorMessage",
      code: "MUST_FOLLOW",
      message: localeString({
        en: "You hold the suit led: play a card of that suit or a Jester.",
        fr: "Tu as la couleur demandée : joue une carte de cette couleur ou un Bouffon.",
        es: "Tienes el palo pedido: juega una carta de ese palo o un Bufón.",
        de: "Du hast die angespielte Farbe: Spiele eine Karte dieser Farbe oder einen Narren.",
      }),
    },
  ],
  engineTexts: [{ _key: "score_round", _type: "engineText", key: "score.round", text: localeText({ en: "Round {n}", fr: "Manche {n}", es: "Ronda {n}", de: "Runde {n}" }) }],
  ...Object.fromEntries(WORD_KEYS.map((key) => [key, localeString({ en: WORDS.en[key], fr: WORDS.fr[key], es: WORDS.es[key], de: WORDS.de[key] })])),
})
