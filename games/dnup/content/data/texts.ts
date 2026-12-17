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

/** Where a word of the board comes from: `verbatim` is the rulebook's own words (a number in the place of a figure, a name in the place of "an opponent", the capitals of a heading in lower case), `composed` is put together from its words (a verb said of a
 * player, a noun given a number), for the owner to read */
type Source = { page: 1 | 2; from: "verbatim" | "composed" }

/**
 * The words of the board: the fields of the "Board" tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts`, which `board-words.test.ts` keeps equal to this list and to the Studio), each in the four languages of the game and each from the rulebook of its
 * language (the owner's English copy, and the publisher's French, Spanish and German rulebooks of the 2026 edition): nothing is made up, and a word the four rulebooks have nothing for is not here. The `{placeholders}` are filled in by the board:
 * `{number}` a round or a Play Area, `{count}` letter tokens or rounds, `{value}` the two values of a card (the active one first, `5/2`, as the rulebook writes "the card of value 1/5"), `{target}` and `{player}` the name of a player. The rulebooks
 * speak to the player as "vous" in French, "tú" in Spanish and "du" in German, and so does the board. A sentence of the history says what the player did and leaves out who, since the ticker heads each turn with the name, so its verb is said of a player
 * ("plays a set of cards"): those are `composed`.
 * - The four actions (p. 1, the list of the actions of a turn, A to D): the word the rulebook sets in bold for each (A Play, B Add 1 card, C Take, D Rotate), on the two pads and over a set, the whole line of the action as a screen reader says it, and the
 *   line of the history.
 * - The round (the noun of the rulebook's headings), what wins (p. 2, "End of the game": "4 or more letter tokens"; at two players "2 rounds"), the Play Areas of two players (p. 2, the diagram),
 *   the goal (p. 1, "Goal of the game"), what to do on a turn (p. 1, step 2: "Perform exactly one of these four actions"), a card (p. 1, "the card of value 1/5").
 * - The ends (p. 2, "End of the round", "End of the game", "2-player game") and the set sent back (p. 1, action A).
 */
export const BOARD_WORDS: (Said & { key: string } & Source)[] = [
  { key: "play", page: 1, from: "verbatim", en: "Play", fr: "Jouer", es: "Juega", de: "Spiele" },
  { key: "add", page: 1, from: "verbatim", en: "Add 1 card", fr: "Ajouter 1 carte", es: "Añade 1 carta", de: "Füge 1 Karte hinzu" },
  { key: "take", page: 1, from: "verbatim", en: "Take", fr: "Prendre", es: "Roba", de: "Nimm" },
  { key: "rotate", page: 1, from: "verbatim", en: "Rotate", fr: "Retourner", es: "Rota", de: "Drehe" },
  { key: "round", page: 1, from: "composed", en: "Round {number}", fr: "Manche {number}", es: "Ronda {number}", de: "Runde {number}" },
  { key: "tokensToWin", page: 2, from: "verbatim", en: "{count} or more letter tokens", fr: "au moins {count} jetons Lettre", es: "{count} o más fichas de Letra", de: "{count} oder mehr Buchstaben-Marker" },
  { key: "roundsToWin", page: 2, from: "composed", en: "{count} rounds", fr: "{count} manches gagnantes", es: "{count} rondas", de: "{count} Runden" },
  { key: "playArea", page: 2, from: "verbatim", en: "Play Area {number}", fr: "Zone {number}", es: "Zona de juego {number}", de: "Spielbereich {number}" },
  {
    key: "goal",
    page: 1,
    from: "verbatim",
    en: "Be the first to get rid of all your cards.",
    fr: "Débarrassez-vous de toutes vos cartes le plus vite possible.",
    es: "Deshazte de todas tus cartas antes que nadie.",
    de: "Werde als Erstes alle deine Karten los.",
  },
  {
    key: "prompt",
    page: 1,
    from: "verbatim",
    en: "Perform exactly one of these four actions",
    fr: "Effectuer 1 seule de ces quatre actions, au choix",
    es: "Realiza exactamente 1 de estas 4 acciones",
    de: "Führe genau 1 dieser 4 Aktionen aus",
  },
  { key: "card", page: 1, from: "verbatim", en: "Card of value {value}", fr: "Carte de valeur {value}", es: "Carta con los valores {value}", de: "Karte mit den Werten {value}" },
  {
    key: "addTo",
    page: 1,
    from: "verbatim",
    en: "Add 1 card to a set in front of {target}",
    fr: "Ajouter 1 carte à une série posée devant {target}",
    es: "Añade 1 carta a un set que esté delante de {target}",
    de: "Füge 1 Karte zu einem Set vor {target} hinzu",
  },
  {
    key: "takeFrom",
    page: 1,
    from: "verbatim",
    en: "Take the set of cards in front of {target}",
    fr: "Prendre la série de cartes posée devant {target}",
    es: "Roba el set de cartas que esté delante de {target}",
    de: "Nimm ein Kartenset auf, das vor {target} liegt",
  },
  { key: "tokens", page: 2, from: "verbatim", en: "{count} letter tokens", fr: "{count} jetons Lettre", es: "{count} fichas de Letra", de: "{count} Buchstaben-Marker" },
  { key: "eventRound", page: 1, from: "composed", en: "begins round {number}", fr: "commence la manche {number}", es: "empieza la ronda {number}", de: "beginnt Runde {number}" },
  { key: "eventDiscard", page: 1, from: "composed", en: "discards a set", fr: "défausse une série", es: "descarta un set", de: "wirft ein Set ab" },
  { key: "eventPlay", page: 1, from: "composed", en: "plays a set of cards", fr: "joue une série de cartes", es: "juega un set de cartas", de: "spielt ein Kartenset aus" },
  {
    key: "eventAdd",
    page: 1,
    from: "composed",
    en: "adds 1 card to a set in front of {target}",
    fr: "ajoute 1 carte à une série posée devant {target}",
    es: "añade 1 carta a un set que está delante de {target}",
    de: "fügt 1 Karte zu einem Set vor {target} hinzu",
  },
  {
    key: "eventTake",
    page: 1,
    from: "composed",
    en: "takes the set of cards in front of {target}",
    fr: "prend la série de cartes posée devant {target}",
    es: "roba el set de cartas que está delante de {target}",
    de: "nimmt ein Kartenset auf, das vor {target} liegt",
  },
  { key: "eventRotate", page: 1, from: "composed", en: "rotates all the cards in their hand", fr: "retourne toutes les cartes de sa main", es: "rota todas las cartas de su mano", de: "dreht alle Handkarten um 180° auf den Kopf" },
  {
    key: "eventBack",
    page: 1,
    from: "composed",
    en: "{player} returns all of the cards from their set to their hand",
    fr: "{player} reprend toutes les cartes de sa série en main",
    es: "{player} devuelve todas las cartas de su set a su mano",
    de: "{player} nimmt das niedrigere Set zurück auf die Hand",
  },
  {
    key: "eventBeaten",
    page: 2,
    from: "composed",
    en: "the cards of {player} are simply discarded",
    fr: "les cartes de {player} sont tout simplement défaussées",
    es: "las cartas de {player} simplemente se descartan",
    de: "das Set von {player} wird abgeworfen",
  },
  { key: "eventFirst", page: 2, from: "verbatim", en: "wins 2 letter tokens", fr: "gagne 2 jetons Lettre", es: "gana 2 fichas de Letra", de: "gewinnt 2 Buchstaben-Marker" },
  { key: "eventSecond", page: 2, from: "verbatim", en: "wins 1 letter token", fr: "gagne 1 jeton Lettre", es: "gana 1 ficha de Letra", de: "gewinnt 1 Buchstaben-Marker" },
  { key: "eventRoundWon", page: 2, from: "composed", en: "wins the round", fr: "remporte la manche", es: "gana la ronda", de: "gewinnt die Runde" },
  { key: "eventEnd", page: 2, from: "verbatim", en: "the round ends", fr: "la manche s’achève", es: "la ronda termina", de: "die Runde endet" },
  { key: "eventOver", page: 2, from: "verbatim", en: "wins the game", fr: "gagne la partie", es: "gana la partida", de: "gewinnt das Spiel" },
  { key: "momentAdd", page: 1, from: "composed", en: "{player} adds a card to your set", fr: "{player} ajoute une carte à ta série", es: "{player} añade una carta a tu set", de: "{player} legt eine Karte an dein Set an" },
  { key: "momentTake", page: 1, from: "composed", en: "{player} takes your set", fr: "{player} prend ta série", es: "{player} toma tu set", de: "{player} nimmt dein Set" },
]

/**
 * The sentences that crown the winner of a table, one of which is read when a game ends: the shared `victoryPhrases` of `texts` (a `localeStringList`, the phrases of a language kept or filled together). The announcement of the end of the game shows
 * what comes before `{pseudo}`, and the board writes the winner and their score under it, in the game's words (`tokens`, "4 letter tokens", or at two players `roundsToWin`, "2 rounds"): so each sentence ends with `{pseudo}` and its words lead to the
 * name. No `{points}`: the total is letter tokens at three to five players and rounds at two, and `{points}` would be a bare number in the sentence. Written for the game in the tone of the rulebooks, for the owner to read: the goal (p. 1, "Be the
 * first to get rid of all your cards", "Débarrassez-vous de toutes vos cartes"), true of the winner whatever the table, since a game is won only by playing one's last cards; the rulebooks' own cry (p. 1, the golden rule: "That’s a dnup!",
 * "C’est un dnup !"); and the better set the goal hopes the opponents will not play (p. 1, "a better set", "de meilleures"). English and French; Spanish and German come later and stay empty meanwhile (the English is shown).
 */
export const VICTORY_PHRASES: Record<"en" | "fr", string[]> = {
  en: ["Not a card left in hand: the game goes to {pseudo}", "That’s a dnup! The game goes to {pseudo}", "No better set could stop {pseudo}"],
  fr: ["Plus aucune carte en main : la partie revient à {pseudo}", "C’est un dnup ! La partie revient à {pseudo}", "Aucune meilleure série n’a pu arrêter {pseudo}"],
}

/**
 * The part of the shared `texts` document that the seed fills: the victory phrases, the engine's words (one keyed item each, the `_key` the Copy page writes), the messages of the game's own error codes (keyed by their code) and the words of the board
 * (one `localeString` each, under the name of its field), so that the seed adds the ones Sanity lacks and keeps the ones edited in the Studio. Everything else of Copy (the interface labels, the messages of the shared codes, which the platform words)
 * is set later and left alone.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    victoryPhrases: { _type: "localeStringList", en: [...VICTORY_PHRASES.en], fr: [...VICTORY_PHRASES.fr] },
    errorMessages: ERROR_MESSAGES.map(({ code, ...words }) => ({ _key: code, _type: "errorMessage", code, message: localeString(words) })),
    engineTexts: ENGINE_TEXTS.map(({ key, ...words }) => ({ _key: engineTextKey(key), _type: "engineText", key, text: localeText(words) })),
    ...Object.fromEntries(BOARD_WORDS.map(({ key, en, fr, es, de }) => [key, localeString({ en, fr, es, de })])),
  }
}
