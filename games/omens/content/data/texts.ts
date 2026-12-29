import { localeString, localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"
import { BOARD_WORDS } from "./board-words.ts"

export const TEXTS_ID = "texts"

/** The messages of the game's own refusals (`ERROR_CODES` of `src/lib/site.ts`); the platform words the others */
export const ERROR_MESSAGES: (Localized & { code: string })[] = [
  { code: "LAW_LOWER", fr: "La Loi demande une carte plus faible que 15.", en: "The Law asks for a card lower than 15.", es: "La Ley pide una carta menor que 15.", de: "Das Gesetz verlangt eine Karte niedriger als 15." },
  { code: "LAW_HIGHER", fr: "La Loi demande une carte plus forte que 15.", en: "The Law asks for a card higher than 15.", es: "La Ley pide una carta mayor que 15.", de: "Das Gesetz verlangt eine Karte höher als 15." },
  { code: "FEAR_STAYS", fr: "La Peur ne se défausse pas avec La Chance.", en: "Luck cannot discard Fear.", es: "La Suerte no puede descartar El Miedo.", de: "Das Glück kann die Angst nicht ablegen." },
  { code: "ANOTHER_CARD", fr: "Choisis une autre carte que celle qui vient d’arriver dans ta main.", en: "Choose another card than the one that has just come to your hand.", es: "Elige otra carta que no sea la que acaba de llegar a tu mano.", de: "Wähle eine andere Karte als die, die gerade auf deine Hand gekommen ist." },
]

/** The names of the score lines that the engine gives by key (`score.*`): the same words as the end screen of the board */
const SCORE_LINES = { rounds: "lineRounds", bouts: "lineBouts", shed: "lineShed" }

/** The sentences over the winners of a table. PBGO's own, for the owner to read */
export const VICTORY_PHRASES: Record<keyof Localized, string[]> = {
  fr: ["Les présages l’avaient annoncé : la victoire revient à {pseudo}", "Tous les signes étaient là : bien joué, {pseudo}"],
  en: ["The omens had foretold it: victory goes to {pseudo}", "Every sign was there: well played, {pseudo}"],
  es: ["Los presagios lo habían anunciado: la victoria es para {pseudo}", "Todas las señales estaban ahí: bien jugado, {pseudo}"],
  de: ["Die Vorzeichen hatten es verkündet: Der Sieg geht an {pseudo}", "Alle Zeichen waren da: Gut gespielt, {pseudo}"],
}

const words = ({ fr, en, es, de }: Localized): Localized => ({ fr, en, es, de })

/** The part of the shared `texts` document that the seed fills: the sentences of the winners, the names of the score lines, the messages of the game's own refusals and the words of the board, one field each */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    victoryPhrases: { _type: "localeStringList", fr: [...VICTORY_PHRASES.fr], en: [...VICTORY_PHRASES.en], es: [...VICTORY_PHRASES.es], de: [...VICTORY_PHRASES.de] },
    engineTexts: Object.entries(SCORE_LINES).map(([key, word]) => ({ _key: `score_${key}`, _type: "engineText", key: `score.${key}`, text: localeText(words(BOARD_WORDS.find((one) => one.key === word)!)) })),
    errorMessages: ERROR_MESSAGES.map(({ code, ...message }) => ({ _key: code, _type: "errorMessage", code, message: localeString(words(message)) })),
    ...Object.fromEntries(BOARD_WORDS.map(({ key, ...word }) => [key, localeString(words(word))])),
  }
}
