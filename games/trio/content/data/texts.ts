import { localeString, localeText } from "@pbgo/content-kit"
import type { Localized, SeedDoc } from "@pbgo/content-kit"

export const TEXTS_ID = "texts"

/**
 * The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (`core/server/settings.ts`: every character outside letters, digits, `_` and `-` becomes `_`). A seed that wrote another one would add each text a second time to a
 * list the Copy page had already saved, since the merge pairs the items by `_key`.
 */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/**
 * The words the engine names by key instead of carrying them (docs/engine/01-the-game/07-parameters.md, "The words of options and scores"): the label and the help of the one option, the mode of the table (`option.spicy.*`), and the line of the score of
 * each trio won (`scoreLines` of `GAME`: `score.trio`, filled with its `{number}`). `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine. The names of the modes are the rulebooks': Simple and Spicy in English, Simple
 * and Picante in French, Mild and Pikant in German (the German booklet's grades), and a trio of a number is the German booklet's "7er-Trio"; Spanish has no rulebook, so its words are PBGO's own. Written for the platform, for the owner to read.
 */
export const ENGINE_TEXTS: (Localized & { key: string })[] = [
  { key: "option.spicy.label", fr: "Mode picante", en: "Spicy mode", es: "Modo picante", de: "Modus Pikant" },
  {
    key: "option.spicy.help",
    fr: "Gagnez avec 2 trios liés plutôt qu’avec 3 trios quelconques. Le trio de 7 gagne toujours aussitôt.",
    en: "Win with 2 connected trios instead of any 3 trios. The trio of 7s still wins at once.",
    es: "Gana con 2 tríos conectados en lugar de 3 tríos cualesquiera. El trío de 7 sigue ganando al instante.",
    de: "Gewinnt mit 2 verbundenen Trios statt mit 3 beliebigen Trios. Das 7er-Trio gewinnt weiterhin sofort.",
  },
  { key: "score.trio", fr: "Trio de {number}", en: "Trio of {number}s", es: "Trío de {number}", de: "{number}er-Trio" },
]

/**
 * The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the places and the hands a card cannot be revealed from, the others being worded by the platform. `parity/engine.test.ts` keeps this list equal to `ERROR_CODES`. A
 * player only meets them through a screen that is out of date, since the board offers no card the engine would refuse. French has the platform's "vous" and the French leaflet's words (le centre de la table, face visible), German the German booklet's
 * (die Tischmitte, offen). Written for the platform, for the owner to read.
 */
export const ERROR_MESSAGES: (Localized & { code: string })[] = [
  {
    code: "EMPTY_PLACE",
    fr: "Il n’y a plus de carte à cet endroit du centre de la table : elle a été gagnée dans un trio.",
    en: "No card lies at that place of the middle any more: it was won in a trio.",
    es: "Ya no hay ninguna carta en ese lugar del centro de la mesa: se ganó en un trío.",
    de: "An dieser Stelle der Tischmitte liegt keine Karte mehr: Sie wurde in einem Trio gewonnen.",
  },
  {
    code: "FACE_UP",
    fr: "Cette carte du centre de la table est déjà face visible.",
    en: "That card of the middle is already face up.",
    es: "Esa carta del centro de la mesa ya está boca arriba.",
    de: "Diese Karte der Tischmitte liegt schon offen.",
  },
  {
    code: "EMPTY_HAND",
    fr: "Cette main n’a plus de carte.",
    en: "That hand holds no card.",
    es: "Esa mano ya no tiene ninguna carta.",
    de: "Diese Hand hat keine Karte mehr.",
  },
]

/**
 * The words of the board: the fields of the "Board" tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts`, which `board-words.test.ts` keeps equal to this list and to the Studio). The `{placeholders}` are filled in by the board: `{number}` is the number of a
 * card, or the place of a card of the middle counted from 1, and `{player}` the name of a player. The board speaks to a player as "tu", like the prompts of the other games. English follows the English leaflet's words (reveal, the middle of the table, the
 * lowest and the highest number, connected trios, the 7 trio), French the French leaflet's (dévoiler, le centre de la table, le plus petit et le plus grand numéro, les trios liés, le trio de 7), German the German booklet's (aufdecken, die Tischmitte, die
 * niedrigste und die höchste Karte, verbundene Trios, das 7er-Trio, Mild und Pikant); Spanish has no rulebook, so its words are PBGO's own. Written for the platform, for the owner to read.
 */
export const BOARD_WORDS: (Localized & { key: string })[] = [
  { key: "start", fr: "Trouvez les trios !", en: "Find the trios!", es: "¡A por los tríos!", de: "Findet die Trios!" },
  { key: "modeSimple", fr: "Mode simple · 3 trios ou le trio de 7", en: "Simple mode · 3 trios or the 7 trio", es: "Modo simple · 3 tríos o el trío de 7", de: "Mild · 3 Trios oder das 7er-Trio" },
  { key: "modeSpicy", fr: "Mode picante · 2 trios liés ou le trio de 7", en: "Spicy mode · 2 connected trios or the 7 trio", es: "Modo picante · 2 tríos conectados o el trío de 7", de: "Pikant · 2 verbundene Trios oder das 7er-Trio" },
  { key: "pickFirst", fr: "Dévoile une carte du centre ou d’une main", en: "Reveal a card of the middle or of a hand", es: "Revela una carta del centro o de una mano", de: "Decke eine Karte der Mitte oder einer Hand auf" },
  { key: "pickSecond", fr: "Trouve un autre {number}", en: "Find another {number}", es: "Encuentra otro {number}", de: "Finde noch eine {number}" },
  { key: "pickThird", fr: "Trouve le dernier {number}", en: "Find the last {number}", es: "Encuentra el último {number}", de: "Finde die letzte {number}" },
  { key: "lowest", fr: "Plus petit", en: "Lowest", es: "Más bajo", de: "Niedrigste" },
  { key: "highest", fr: "Plus grand", en: "Highest", es: "Más alto", de: "Höchste" },
  { key: "revealPlace", fr: "Dévoiler la carte {number} du centre", en: "Reveal card {number} of the middle", es: "Revelar la carta {number} del centro", de: "Karte {number} der Mitte aufdecken" },
  { key: "revealLowest", fr: "Dévoiler le plus petit numéro de {player}", en: "Reveal the lowest card of {player}", es: "Revelar la carta más baja de {player}", de: "Die niedrigste Karte von {player} aufdecken" },
  { key: "revealHighest", fr: "Dévoiler le plus grand numéro de {player}", en: "Reveal the highest card of {player}", es: "Revelar la carta más alta de {player}", de: "Die höchste Karte von {player} aufdecken" },
  { key: "revealOwnLowest", fr: "Dévoiler ton plus petit numéro", en: "Reveal your lowest card", es: "Revelar tu carta más baja", de: "Deine niedrigste Karte aufdecken" },
  { key: "revealOwnHighest", fr: "Dévoiler ton plus grand numéro", en: "Reveal your highest card", es: "Revelar tu carta más alta", de: "Deine höchste Karte aufdecken" },
  { key: "eventStart", fr: "Joue en premier", en: "Plays first", es: "Juega primero", de: "Beginnt" },
  { key: "eventMiddle", fr: "Dévoile une carte du centre", en: "Reveals a card of the middle", es: "Revela una carta del centro", de: "Deckt eine Karte der Mitte auf" },
  { key: "eventLowest", fr: "Demande à {player} son plus petit numéro", en: "Asks {player} for their lowest card", es: "Pide a {player} su carta más baja", de: "Fragt {player} nach der niedrigsten Karte" },
  { key: "eventHighest", fr: "Demande à {player} son plus grand numéro", en: "Asks {player} for their highest card", es: "Pide a {player} su carta más alta", de: "Fragt {player} nach der höchsten Karte" },
  { key: "eventOwnLowest", fr: "Dévoile son plus petit numéro", en: "Reveals their own lowest card", es: "Revela su propia carta más baja", de: "Deckt die eigene niedrigste Karte auf" },
  { key: "eventOwnHighest", fr: "Dévoile son plus grand numéro", en: "Reveals their own highest card", es: "Revela su propia carta más alta", de: "Deckt die eigene höchste Karte auf" },
  { key: "eventMiss", fr: "Deux numéros différents : tout est remis en place", en: "Two different numbers: the cards go back", es: "Dos números distintos: las cartas vuelven a su sitio", de: "Zwei verschiedene Zahlen: Die Karten gehen zurück" },
  { key: "eventTrio", fr: "Gagne le trio de {number}", en: "Wins the trio of {number}s", es: "Gana el trío de {number}", de: "Gewinnt das {number}er-Trio" },
  { key: "eventEnd", fr: "Remporte la partie", en: "Wins the game", es: "Gana la partida", de: "Gewinnt die Partie" },
  { key: "goalTrios", fr: "Trois trios", en: "Three trios", es: "Tres tríos", de: "Drei Trios" },
  { key: "goalConnected", fr: "Deux trios liés", en: "Two connected trios", es: "Dos tríos conectados", de: "Zwei verbundene Trios" },
  { key: "goalSevens", fr: "Le trio de 7", en: "The 7 trio", es: "El trío de 7", de: "Das 7er-Trio" },
  { key: "momentLowest", fr: "{player} demande ton plus petit numéro", en: "{player} asks for your lowest card", es: "{player} te pide tu carta más baja", de: "{player} fragt dich nach deiner niedrigsten Karte" },
  { key: "momentHighest", fr: "{player} demande ton plus grand numéro", en: "{player} asks for your highest card", es: "{player} te pide tu carta más alta", de: "{player} fragt dich nach deiner höchsten Karte" },
]

/**
 * The sentences that crown the winner of a table: the shared `victoryPhrases` of `texts` (a `localeStringList`), which the Launch list of the gamemaster asks for in every language (`missingTexts` of core) and which a board that announces the end
 * with `winnerAnnouncement` shows, the words before `{pseudo}` over the winner's name. Trio's board announces the goal reached instead (`goalTrios`, `goalConnected`, `goalSevens`), so it reads none of them; they are written all the same, go-live
 * (GAM-136), so that the game's texts are whole and nothing reads missing. Each ends with `{pseudo}`; no `{points}`, since Trio counts none (the trios decide only the goal, p. 5). Written for the platform from each leaflet's words, for the owner to
 * read: the English one's (the deal sealed, trios won before the opponents, victory: pp. 1, 4, 5), the French one's (un trio gagné, gagner des trios avant ses adversaires, la victoire), the German one's (ein Trio gesammelt, die Partie gewinnen);
 * Spanish has no rulebook and is PBGO's own.
 */
export const VICTORY_PHRASES: Record<keyof Localized, string[]> = {
  fr: [
    "Le dernier trio est gagné : la partie revient à {pseudo}",
    "Des trios gagnés avant tous ses adversaires : bien joué, {pseudo}",
    "Une mémoire qui n’a rien laissé passer : la victoire revient à {pseudo}",
  ],
  en: [
    "The last trio is found and the deal is sealed: victory goes to {pseudo}",
    "Trios won before every opponent: well played, {pseudo}",
    "A memory that let nothing slip: the game goes to {pseudo}",
  ],
  es: [
    "El último trío está ganado: la partida es para {pseudo}",
    "Tríos ganados antes que nadie: bien jugado, {pseudo}",
    "Una memoria a la que no se le escapa nada: la victoria es para {pseudo}",
  ],
  de: [
    "Das letzte Trio ist gesammelt: Die Partie gewinnt {pseudo}",
    "Schneller gesammelt als alle anderen: Gut gespielt, {pseudo}",
    "Ein Gedächtnis, dem nichts entgeht: Der Sieg geht an {pseudo}",
  ],
}

/** A `localeString` of the four languages from one of the lists above (the key, or the code, left out) */
const words = ({ fr, en, es, de }: Localized): Localized => ({ fr, en, es, de })

/**
 * The part of the shared `texts` document that the seed fills: the victory phrases (go-live), the engine's words (one keyed item each, the `_key` the Copy page writes), the messages of the game's own error codes (one keyed item each, keyed by its
 * code) and the words of the board (one `localeString` each, under the name of its field), so that the seed adds the ones Sanity lacks and keeps the ones edited in the Studio. Everything else of Copy (the interface labels, the messages of the shared
 * codes, which the platform words) is set in the Studio and left alone.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    victoryPhrases: { _type: "localeStringList", fr: [...VICTORY_PHRASES.fr], en: [...VICTORY_PHRASES.en], es: [...VICTORY_PHRASES.es], de: [...VICTORY_PHRASES.de] },
    engineTexts:ENGINE_TEXTS.map(({ key, ...text }) => ({ _key: engineTextKey(key), _type: "engineText", key, text: localeText(words(text)) })),
    errorMessages: ERROR_MESSAGES.map(({ code, ...message }) => ({ _key: code, _type: "errorMessage", code, message: localeString(words(message)) })),
    ...Object.fromEntries(BOARD_WORDS.map(({ key, ...word }) => [key, localeString(words(word))])),
  }
}
