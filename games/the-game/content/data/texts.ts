import { localeString, localeText } from "@pbgo/content-kit"
import type { SeedDoc } from "@pbgo/content-kit"
import { BOARD_WORDS } from "./board-words.ts"

export const TEXTS_ID = "texts"

/**
 * The words the platform asks of the game's Sanity project, in the four languages. The two options are those of the rulebook's page for experts.
 */
const ENGINE_TEXTS = [
  { key: "option.expert.label", en: "Expert: 3 cards a turn", fr: "Expert : 3 cartes par tour", es: "Experto: 3 cartas por turno", de: "Profi: 3 Karten pro Zug" },
  { key: "option.smallHands.label", en: "One card fewer in hand", fr: "Une carte de moins en main", es: "Una carta menos en la mano", de: "Eine Handkarte weniger" },
  { key: "score.placed", en: "Cards laid", fr: "Cartes posées", es: "Cartas colocadas", de: "Abgelegte Karten" },
]

const ERROR_MESSAGES = [{ code: "DOES_NOT_FIT", en: "That card does not go on that pile", fr: "Cette carte ne va pas sur cette pile", es: "Esa carta no va en ese montón", de: "Diese Karte passt nicht auf diesen Stapel" }]

export const buildTexts = (): SeedDoc => ({
  _id: TEXTS_ID,
  _type: "texts",
  victoryPhrases: { _type: "localeStringList", en: ["You beat The Game!"], fr: ["Vous avez battu The Game !"], es: ["¡Habéis vencido a The Game!"], de: ["Ihr habt The Game besiegt!"] },
  errorMessages: ERROR_MESSAGES.map(({ code, ...words }) => ({ _key: code, _type: "errorMessage", code, message: localeString(words) })),
  ...Object.fromEntries(BOARD_WORDS.map(({ key, ...words }) => [key, localeString(words)])),
  engineTexts: ENGINE_TEXTS.map(({ key, ...words }) => ({ _key: key.replace(/[^A-Za-z0-9_-]/g, "_"), _type: "engineText", key, text: localeText(words) })),
})
