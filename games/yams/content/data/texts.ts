import { localeString, localeText, type SeedDoc } from "@pbgo/content-kit"

export const TEXTS_ID = "texts"

/** A word of the game in the four languages: the traditional words of each language for the boxes of the sheet (a full house is "full" in French, "full" in Spanish, "Full House" in German). */
export type Word = { en: string; fr: string; es: string; de: string }

/** The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (every character outside letters, digits, `_` and `-` becomes `_`). */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/** The words the engine names by key instead of carrying them: its three options and the score line of the end screen. `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine. */
export const ENGINE_TEXTS: (Word & { key: string })[] = [
  { key: "option.extraYams.label", en: "Bonus Yam's", fr: "Yam's bonus", es: "Yam's extra", de: "Bonus-Yam's" },
  { key: "option.extraYams.help", en: "Once the Yam's box holds 50, every other Yam's adds 100 points.", fr: "Une fois la case Yam's à 50, chaque autre Yam's rapporte 100 points de plus.", es: "Con la casilla Yam's en 50, cada Yam's más suma 100 puntos.", de: "Steht 50 im Yam's-Feld, bringt jeder weitere Yam's 100 Punkte." },
  { key: "option.turnSeconds.label", en: "Seconds per step", fr: "Secondes par étape", es: "Segundos por paso", de: "Sekunden pro Schritt" },
  { key: "option.turnSeconds.help", en: "0: no clock. Otherwise the dice are rolled, or written in the best box, when the time is up.", fr: "0 : pas de chrono. Sinon les dés sont lancés, ou inscrits dans la meilleure case, à la fin du temps.", es: "0: sin reloj. Si no, los dados se tiran, o se anotan en la mejor casilla, al acabarse el tiempo.", de: "0: keine Uhr. Sonst wird gewürfelt oder ins beste Feld eingetragen, wenn die Zeit um ist." },
  { key: "score.upper", en: "Upper part", fr: "Partie haute", es: "Parte superior", de: "Oberer Teil" },
  { key: "score.bonus", en: "Bonus", fr: "Bonus", es: "Bonificación", de: "Bonus" },
  { key: "score.lower", en: "Lower part", fr: "Partie basse", es: "Parte inferior", de: "Unterer Teil" },
  { key: "score.extra", en: "Bonus Yam's", fr: "Yam's bonus", es: "Yam's extra", de: "Bonus-Yam's" },
]

/** The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the rules only Yam's can explain. A player meets one through a screen that is out of date only. */
export const ERROR_MESSAGES: (Word & { code: string })[] = [
  { code: "INVALID_KEEP", en: "Keep up to 4 different dice before rolling again.", fr: "Garde au plus 4 dés différents avant de relancer.", es: "Guarda como mucho 4 dados distintos antes de volver a tirar.", de: "Behalte höchstens 4 verschiedene Würfel, bevor du neu würfelst." },
  { code: "NO_ROLL_LEFT", en: "3 rolls already: write the dice in a box.", fr: "Déjà 3 lancers : inscris les dés dans une case.", es: "Ya van 3 tiradas: anota los dados en una casilla.", de: "Schon 3 Würfe: Trage die Würfel in ein Feld ein." },
  { code: "ROLL_FIRST", en: "Roll the dice before writing in a box.", fr: "Lance les dés avant d’inscrire une case.", es: "Tira los dados antes de anotar una casilla.", de: "Würfle, bevor du ein Feld einträgst." },
  { code: "INVALID_CATEGORY", en: "This box is not on the sheet.", fr: "Cette case n’existe pas sur la feuille.", es: "Esta casilla no está en la hoja.", de: "Dieses Feld gibt es auf dem Block nicht." },
  { code: "CATEGORY_TAKEN", en: "This box is already filled.", fr: "Cette case est déjà remplie.", es: "Esta casilla ya está anotada.", de: "Dieses Feld ist schon ausgefüllt." },
]

/**
 * The words of the board: the fields of the Board tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts` and `BOARD_WORD_TITLES` of the Studio, which `board-words.test.ts` keeps equal to this list). The
 * `{placeholders}` are filled in by the board: `{count}` a number of rolls, `{number}` a round, `{value}` the face of a die, `{dice}` the faces rolled, `{points}` a number of points, `{box}` the name of a box. The board
 * speaks to a player as "tu", like the other games.
 */
export const BOARD_WORDS: (Word & { key: string })[] = [
  { key: "start", en: "Roll the dice!", fr: "À vos dés !", es: "¡A los dados!", de: "Würfel los!" },
  { key: "roundNumber", en: "Round {number}/13", fr: "Tour {number}/13", es: "Ronda {number}/13", de: "Runde {number}/13" },
  { key: "lastRound", en: "Last round", fr: "Dernier tour", es: "Última ronda", de: "Letzte Runde" },
  { key: "rollDice", en: "Roll the dice", fr: "Lance les dés", es: "Tira los dados", de: "Würfle" },
  { key: "rollAgain", en: "Keep dice and roll again, or write in a box", fr: "Garde des dés et relance, ou inscris une case", es: "Guarda dados y vuelve a tirar, o anota una casilla", de: "Behalte Würfel und würfle neu, oder trage ein Feld ein" },
  { key: "chooseBox", en: "Write the dice in a box", fr: "Inscris les dés dans une case", es: "Anota los dados en una casilla", de: "Trage die Würfel in ein Feld ein" },
  { key: "rollsLeft", en: "{count} roll(s) left", fr: "{count} lancer(s) restant(s)", es: "{count} tirada(s) restante(s)", de: "noch {count} Wurf/Würfe" },
  { key: "rollHere", en: "Roll the dice", fr: "Lancer les dés", es: "Tirar los dados", de: "Würfeln" },
  { key: "keepDie", en: "Keep the die {value}", fr: "Garder le dé {value}", es: "Guardar el dado {value}", de: "Würfel {value} behalten" },
  { key: "releaseDie", en: "Roll the die {value} again", fr: "Relancer le dé {value}", es: "Volver a tirar el dado {value}", de: "Würfel {value} neu würfeln" },
  { key: "writeBox", en: "Write {points} in {box}", fr: "Inscrire {points} en {box}", es: "Anotar {points} en {box}", de: "{points} bei {box} eintragen" },
  { key: "ones", en: "Ones", fr: "As", es: "Unos", de: "Einser" },
  { key: "twos", en: "Twos", fr: "Deux", es: "Doses", de: "Zweier" },
  { key: "threes", en: "Threes", fr: "Trois", es: "Treses", de: "Dreier" },
  { key: "fours", en: "Fours", fr: "Quatre", es: "Cuatros", de: "Vierer" },
  { key: "fives", en: "Fives", fr: "Cinq", es: "Cincos", de: "Fünfer" },
  { key: "sixes", en: "Sixes", fr: "Six", es: "Seises", de: "Sechser" },
  { key: "threeKind", en: "Three of a kind", fr: "Brelan", es: "Trío", de: "Dreierpasch" },
  { key: "fourKind", en: "Four of a kind", fr: "Carré", es: "Póker", de: "Viererpasch" },
  { key: "fullHouse", en: "Full house", fr: "Full", es: "Full", de: "Full House" },
  { key: "smallStraight", en: "Small straight", fr: "Petite suite", es: "Escalera corta", de: "Kleine Straße" },
  { key: "largeStraight", en: "Large straight", fr: "Grande suite", es: "Escalera larga", de: "Große Straße" },
  { key: "yams", en: "Yam's", fr: "Yam's", es: "Yam's", de: "Yam's" },
  { key: "chance", en: "Chance", fr: "Chance", es: "Chance", de: "Chance" },
  { key: "upperTotal", en: "Total", fr: "Total", es: "Total", de: "Summe" },
  { key: "upperBonus", en: "Bonus (63+)", fr: "Bonus (63+)", es: "Bonificación (63+)", de: "Bonus (63+)" },
  { key: "grandTotal", en: "Grand total", fr: "Total général", es: "Total final", de: "Endsumme" },
  { key: "yamsRolled", en: "Yam's!", fr: "Yam's !", es: "¡Yam's!", de: "Yam's!" },
  { key: "bonusReached", en: "Bonus!", fr: "Bonus !", es: "¡Bonificación!", de: "Bonus!" },
  { key: "eventRound", en: "Round {number}", fr: "Tour {number}", es: "Ronda {number}", de: "Runde {number}" },
  { key: "eventRoll", en: "Rolls {dice}", fr: "Lance {dice}", es: "Tira {dice}", de: "Würfelt {dice}" },
  { key: "eventScore", en: "Writes {points} in {box}", fr: "Inscrit {points} en {box}", es: "Anota {points} en {box}", de: "Trägt {points} bei {box} ein" },
  { key: "eventBonus", en: "Bonus +{points}", fr: "Bonus +{points}", es: "Bonificación +{points}", de: "Bonus +{points}" },
  { key: "eventExtra", en: "Bonus Yam's +{points}", fr: "Yam's bonus +{points}", es: "Yam's extra +{points}", de: "Bonus-Yam's +{points}" },
]

/** The phrase of the end of the game: the highest total of the sheet wins. `{pseudo}` is the winner and `{points}` their total, the way the Copy page names them. */
export const VICTORY_PHRASES: Record<keyof Word, string[]> = {
  en: ["{pseudo} fills the best sheet: {points} pts"],
  fr: ["{pseudo} remplit la meilleure feuille : {points} pts"],
  es: ["{pseudo} completa la mejor hoja: {points} pts"],
  de: ["{pseudo} hat den besten Block: {points} Pkt."],
}

/** The part of the shared `texts` document that the seed fills: the game's error messages, the engine's words, the words of the board and the victory phrase. The rest of Copy is set in the Studio and left alone. */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    victoryPhrases: { _type: "localeStringList", en: [...VICTORY_PHRASES.en], fr: [...VICTORY_PHRASES.fr], es: [...VICTORY_PHRASES.es], de: [...VICTORY_PHRASES.de] },
    errorMessages: ERROR_MESSAGES.map(({ code, ...message }) => ({ _key: code, _type: "errorMessage", code, message: localeString(message) })),
    engineTexts: ENGINE_TEXTS.map(({ key, ...text }) => ({ _key: engineTextKey(key), _type: "engineText", key, text: localeText(text) })),
    ...Object.fromEntries(BOARD_WORDS.map(({ key, ...word }) => [key, localeString(word)])),
  }
}
