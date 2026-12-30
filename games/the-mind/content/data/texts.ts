import { localeString, localeText } from "@pbgo/content-kit"
import type { SeedDoc } from "@pbgo/content-kit"
import { BOARD_WORDS } from "./board-words.ts"

export const TEXTS_ID = "texts"

/** The words the platform asks of the game's Sanity project, in the four languages */
const ENGINE_TEXTS = [{ key: "score.levels", en: "Levels cleared", fr: "Niveaux réussis", es: "Niveles superados", de: "Geschaffte Level" }]

const ERROR_MESSAGES = [
  { code: "NOT_LOWEST", en: "You always play your lowest card", fr: "Tu joues toujours ta plus petite carte", es: "Siempre juegas tu carta más baja", de: "Du spielst immer deine niedrigste Karte" },
  { code: "NO_STAR", en: "No throwing star left", fr: "Plus de shuriken", es: "No quedan shurikens", de: "Kein Wurfstern mehr" },
]

export const buildTexts = (): SeedDoc => ({
  _id: TEXTS_ID,
  _type: "texts",
  victoryPhrases: { _type: "localeStringList", en: ["You are one!"], fr: ["Vous ne faites plus qu’un !"], es: ["¡Sois uno solo!"], de: ["Ihr seid eins!"] },
  errorMessages: ERROR_MESSAGES.map(({ code, ...words }) => ({ _key: code, _type: "errorMessage", code, message: localeString(words) })),
  ...Object.fromEntries(BOARD_WORDS.map(({ key, ...words }) => [key, localeString(words)])),
  engineTexts: ENGINE_TEXTS.map(({ key, ...words }) => ({ _key: key.replace(/[^A-Za-z0-9_-]/g, "_"), _type: "engineText", key, text: localeText(words) })),
})
