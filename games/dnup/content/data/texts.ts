import { localeString, localeText } from "@pbgo/content-kit"
import type { SeedDoc } from "@pbgo/content-kit"

export const TEXTS_ID = "texts"

/** A text in the four languages of the game, each from the rulebook of its language (the owner's English copy, and the publisher's French, Spanish and German rulebooks of the 2026 edition). */
type Said = { en: string; fr: string; es: string; de: string }

/**
 * The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (`core/server/settings.ts`: every character outside letters, digits, `_` and `-` becomes `_`). A seed that wrote another one would add each text a second time to a
 * list the Copy page had already saved, since the merge pairs the items by `_key`.
 */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/**
 * The words the engine names by key instead of carrying them (docs/engine/01-the-game/07-parameters.md, "The words of options and scores"): the game has no option, so only the lines of the score of a player, listed in `scoreLines` of `GAME`
 * (`score.<line>`). `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine.
 * - `score.tokens`, the letter tokens a player holds at three to five players: the name the four rulebooks give them in their list of contents (p. 1: "16 Letter tokens", "16 jetons Lettre", "16 fichas de Letra", "16 Buchstaben-Marker").
 * - `score.rounds`, the rounds a player won at two players: the French is the rulebook's own words (p. 2, "La partie se joue en 2 manches gagnantes"); the English, Spanish and German are put together from the words of their rulebook's sentence
 *   (p. 2: "The first player to win 2 rounds wins the game", "Quien primero gane 2 rondas gana la partida", "Wer als Erstes 2 Runden gewinnt, gewinnt das Spiel"), for the owner to read.
 */
export const ENGINE_TEXTS: (Said & { key: string })[] = [
  { key: "score.tokens", en: "Letter tokens", fr: "Jetons Lettre", es: "Fichas de Letra", de: "Buchstaben-Marker" },
  { key: "score.rounds", en: "Rounds won", fr: "Manches gagnantes", es: "Rondas ganadas", de: "Gewonnene Runden" },
]

/**
 * The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the refusals only dnup can explain, the others being worded by the platform. `parity/engine.test.ts` keeps this list equal to `ERROR_CODES`. Each message is
 * the sentence of the rulebook that states the rule broken, in the rulebook of its language, as it is printed (a lower-case start written upper-case, a lead-in such as "However," left out): a player only meets one through a screen that is out of
 * date, since the board offers only what the engine accepts (`me.moves`). The rulebooks speak to the player as "vous" in French, "tú" in Spanish and "du" in German, as the platform does.
 */
export const ERROR_MESSAGES: (Said & { code: string })[] = [
  {
    // p. 1, Card sets
    code: "MIXED_VALUES",
    en: "A set consists of one or more cards of the same active value.",
    fr: "Une série comprend 1 ou plusieurs cartes de même valeur active.",
    es: "Un set está formado por 1 o más cartas del mismo valor activo.",
    de: "Ein Set besteht aus einer oder mehreren Karten mit demselben aktiven Wert.",
  },
  {
    // p. 1, action A
    code: "SET_TOO_LOW",
    en: "If another player already has a set of the same size as the one you wish to play, your set must have a higher value.",
    fr: "Si un autre joueur a déjà posé sur la table une série de même taille que celle que vous souhaitez jouer, la vôtre doit être de valeur supérieure.",
    es: "Si otro participante ya tiene un set del mismo tamaño que el que tú quieres jugar, tu set debe tener un valor más alto.",
    de: "Falls vor einer anderen Person bereits ein Set derselben Größe ausliegt, muss dein Set einen höheren Wert haben.",
  },
  {
    // p. 2, action B
    code: "VALUE_MISMATCH",
    en: "The value of the card played must match the value of the set to which it is added.",
    fr: "La valeur de la carte jouée doit être égale à la valeur de la série à laquelle elle est ajoutée.",
    es: "La carta que juegues debe ser del mismo valor que el set al que la vas a añadir.",
    de: "Der Wert der ausgespielten Karte muss dem Wert des Sets entsprechen, zu dem du sie hinzufügst.",
  },
  {
    // p. 2, action B
    code: "ADD_TOO_LOW",
    en: "If, by adding your card to a set, it now has the same size as another set on the table, the value of the set you are adding to must be greater than the value of the other set.",
    fr: "Une fois votre carte ajoutée à une série, la valeur de cette dernière doit être supérieure à celle de toute autre série de même taille déjà posée sur la table.",
    es: "Si, al añadir tu carta al set, este pasa a tener el mismo tamaño que otro de los sets que están sobre la mesa, el valor del set al que estás añadiendo la carta debe ser más alto que el valor del otro set.",
    de: "Wenn durch das Hinzufügen deiner Karte zwei Sets mit derselben Größe entstehen, muss der Wert des Sets, zu dem du eine Karte hinzufügst, größer sein als der des anderen Sets.",
  },
]

/**
 * The part of the shared `texts` document that the seed fills: the engine's words (one keyed item each, the `_key` the Copy page writes) and the messages of the game's own error codes (keyed by their code), so that the seed adds the ones Sanity
 * lacks and keeps the ones edited in the Studio. Everything else of Copy (the words of the board, which come with the board, the victory phrases, the interface labels, the messages of the shared codes, which the platform words) is set later
 * and left alone.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    errorMessages: ERROR_MESSAGES.map(({ code, ...words }) => ({ _key: code, _type: "errorMessage", code, message: localeString(words) })),
    engineTexts: ENGINE_TEXTS.map(({ key, ...words }) => ({ _key: engineTextKey(key), _type: "engineText", key, text: localeText(words) })),
  }
}
