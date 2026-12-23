import { localeString, localeText } from "@pbgo/content-kit"
import type { LanguageId, SeedDoc } from "@pbgo/content-kit"

export const TEXTS_ID = "texts"

/**
 * The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (`core/server/settings.ts`: every character outside letters, digits, `_` and `-` becomes `_`). A seed that wrote another one would add each text a second time to a
 * list the Copy page had already saved, since the merge pairs the items by `_key`.
 */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/**
 * The words the engine names by key instead of carrying them (docs/engine/01-the-game/07-parameters.md, "The words of options and scores"): the one option of a table and the four lines of the score of a player. The keys are the engine's
 * (`option.<option>.label`, `option.<option>.help`, `score.<line>`), and `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine. They are Flip 7's words, word for word (its `content/data/texts.ts`), since the
 * option and the lines of the score are Flip 7's: French is its booklet's, English the base every language falls back to, Spanish and German were written to read, for the owner to check in the Studio.
 */
export const ENGINE_TEXTS = [
  {
    key: "option.targetScore.label",
    fr: "Score à atteindre",
    en: "Target score",
    es: "Puntuación objetivo",
    de: "Zielpunktzahl",
  },
  {
    key: "option.targetScore.help",
    fr: "À la fin d’une manche, le premier à atteindre ce total remporte la partie : 200 points dans les règles, moins pour une partie plus courte.",
    en: "At the end of a round, the first player to reach this total wins the game: 200 points in the rules, fewer for a shorter game.",
    es: "Al final de una ronda, el primero en alcanzar este total gana la partida: 200 puntos según las reglas, menos para una partida más corta.",
    de: "Am Ende einer Runde gewinnt, wer als Erstes diese Punktzahl erreicht: 200 Punkte nach den Regeln, weniger für ein kürzeres Spiel.",
  },
  { key: "score.rounds", fr: "Manches jouées", en: "Rounds played", es: "Rondas jugadas", de: "Gespielte Runden" },
  { key: "score.bestRound", fr: "Meilleure manche", en: "Best round", es: "Mejor ronda", de: "Beste Runde" },
  { key: "score.flip7", fr: "Flip 7 réussis", en: "Flip 7s made", es: "Flip 7 logrados", de: "Geschaffte Flip 7" },
  { key: "score.busts", fr: "Manches ratées", en: "Busted rounds", es: "Rondas fallidas", de: "Verzockte Runden" },
]

/**
 * The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the refusals only this game can explain, the others being worded by the platform. `parity/engine.test.ts` keeps this list equal to `ERROR_CODES`. A player only
 * meets them through a screen that is out of date, since the board does not offer a stay that the view says is impossible (`canStay`). `CANNOT_STAY` is Flip 7's word for word; `MUST_HIT` says the booklets' own words of The Zero (EN p. 8: "You must
 * continue to hit on your turn"; FR: "Vous ne pouvez pas stopper à votre tour"). French has the platform's "vous", Spanish and German its "tú" and "du"; Spanish and German are written to read, for the owner to check in the Studio.
 */
export const ERROR_MESSAGES = [
  {
    code: "CANNOT_STAY",
    fr: "Vous ne pouvez pas vous arrêter tant que vous n’avez aucune carte devant vous : piochez d’abord.",
    en: "You can’t stay with nothing in front of you: hit first.",
    es: "No puedes plantarte sin ninguna carta delante: roba una primero.",
    de: "Du kannst nicht aussteigen, solange keine Karte vor dir liegt: nimm zuerst noch eine.",
  },
  {
    code: "MUST_HIT",
    fr: "Le Zéro est devant vous : vous ne pouvez pas stopper à votre tour.",
    en: "The Zero is in front of you: you must keep hitting on your turn.",
    es: "Tienes el Cero delante: debes seguir pidiendo carta en tu turno.",
    de: "Die Null liegt vor dir: du musst in deinem Zug noch eine nehmen.",
  },
]

/**
 * The words of the board: the fields of the "Board" tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts`, which a test keeps equal to this list and to the Studio). The `{placeholders}` are filled in by the board: `{target}` and `{player}` are
 * players, `{card}` and `{other}` cards (a figure, a sign, or the name of a card named by words; a list of them for the cards a line loses), `{points}` and `{number}` numbers. Every language has the same ones. The sentences of the history say what a
 * player did and leave out who: the ticker of the HUD shows the player's name as the heading of their turn, so each reads after it ("Alex" then "stays at 21").
 *
 * Flip 7's words come first, word for word as its seed writes them and as they are published in its Sanity project, but for its Deal (the clock of the break deals the next round) and three the owner asked to word again (2026-12-04): `eventStay`, since a
 * stay banks nothing before the end of the round, in the four languages, and `busted` and `eventBust` in French, which say "sauter" as this game's French booklet does where Flip 7's say "doublon". Then the words of this game's own cards. French
 * follows the French booklet (encore, stop, sauter, manche, cibler un joueur), English is the base every language falls back to, German
 * follows the booklet of the KOSMOS edition («Flip 7: Voll Fies!»: noch eine, Stopp, aussteigen, sich verzocken, klauen, ablegen), Spanish is written to read: it is for the owner to check in the Studio. No sentence ends on an
 * ellipsis, none has a gender to agree with (a card may be a figure or the name of a card named by words), and none puts a name after a French "de", which a name beginning with a vowel would want as "d’".
 */
export const BOARD_WORDS = [
  { key: "hit", fr: "Encore", en: "Hit", es: "Pedir carta", de: "Noch eine" },
  { key: "stay", fr: "Stop", en: "Stay", es: "Plantarse", de: "Stopp" },
  { key: "targetPlayer", fr: "Donner à {target}", en: "Give it to {target}", es: "Dárselo a {target}", de: "An {target} geben" },
  {
    key: "targetCard",
    fr: "Choisis le joueur qui reçoit {card}",
    en: "Choose the player who gets {card}",
    es: "Elige al jugador que recibe {card}",
    de: "Wähle den Spieler, der {card} bekommt",
  },
  {
    key: "promptMustHit",
    fr: "Avec {card} devant toi, tu ne peux pas stopper",
    en: "With {card} in front of you, you can’t stay",
    es: "Con {card} delante, no puedes plantarte",
    de: "Mit {card} vor dir kannst du nicht aussteigen",
  },
  { key: "promptSteal", fr: "Choisis la carte que tu voles", en: "Choose the card you steal", es: "Elige la carta que robas", de: "Wähle die Karte, die du klaust" },
  {
    key: "promptSwap",
    fr: "Choisis deux cartes de deux joueurs à échanger",
    en: "Choose two cards of two players to swap",
    es: "Elige dos cartas de dos jugadores para intercambiarlas",
    de: "Wähle zwei Karten von zwei Spielern zum Tauschen",
  },
  {
    key: "promptSwapSecond",
    fr: "Choisis la carte à échanger avec {card}",
    en: "Choose the card to swap with {card}",
    es: "Elige la carta que intercambias por {card}",
    de: "Wähle die Karte, die du gegen {card} tauschst",
  },
  { key: "promptDiscard", fr: "Choisis la carte à défausser", en: "Choose the card to discard", es: "Elige la carta que se descarta", de: "Wähle die Karte, die abgelegt wird" },
  { key: "stealCard", fr: "Voler {card} à {target}", en: "Steal {card} from {target}", es: "Robar {card} a {target}", de: "{card} von {target} klauen" },
  { key: "swapCard", fr: "Échanger {card} ({target})", en: "Swap {card} ({target})", es: "Intercambiar {card} ({target})", de: "{card} ({target}) tauschen" },
  { key: "discardCard", fr: "Défausser {card} ({target})", en: "Discard {card} ({target})", es: "Descartar {card} ({target})", de: "{card} ({target}) ablegen" },
  { key: "round", fr: "Manche {number}", en: "Round {number}", es: "Ronda {number}", de: "Runde {number}" },
  { key: "firstTo", fr: "Premier à {points}", en: "First to {points}", es: "Primero a {points}", de: "Erster bei {points}" },
  { key: "busted", fr: "Sauté", en: "Bust", es: "Repetida", de: "Verzockt" },
  { key: "stayed", fr: "Arrêté", en: "Stayed", es: "Plantado", de: "Ausgestiegen" },
  { key: "start", fr: "On retourne !", en: "Let’s flip!", es: "¡A voltear!", de: "Los geht’s!" },
  { key: "flip7", fr: "Flip 7 !", en: "Flip 7!", es: "¡Flip 7!", de: "Flip 7!" },
  { key: "eventRound", fr: "distribue la manche {number}", en: "deals round {number}", es: "reparte la ronda {number}", de: "gibt Runde {number}" },
  { key: "eventDeal", fr: "reçoit {card}", en: "is dealt {card}", es: "recibe {card}", de: "bekommt {card}" },
  { key: "eventHit", fr: "en reprend une et retourne {card}", en: "hits and turns over {card}", es: "pide carta y voltea {card}", de: "nimmt noch eine und deckt {card} auf" },
  { key: "eventFlip", fr: "retourne {card}", en: "flips {card}", es: "voltea {card}", de: "deckt {card} auf" },
  { key: "eventMore", fr: "en prend une dernière : {card}", en: "takes just one more: {card}", es: "toma una última: {card}", de: "nimmt noch eine letzte: {card}" },
  { key: "eventStay", fr: "s’arrête à {points}", en: "stays at {points}", es: "se planta con {points}", de: "steigt mit {points} aus" },
  { key: "eventBust", fr: "saute avec {card}", en: "busts on {card}", es: "repite {card} y queda fuera", de: "hat sich mit {card} verzockt" },
  { key: "eventPlay", fr: "donne {card} à {target}", en: "gives {card} to {target}", es: "da {card} a {target}", de: "gibt {card} an {target}" },
  { key: "eventKeep", fr: "garde {card}", en: "keeps {card}", es: "se queda con {card}", de: "behält {card}" },
  { key: "eventSteal", fr: "vole {card} à {target}", en: "steals {card} from {target}", es: "roba {card} a {target}", de: "klaut {card} von {target}" },
  {
    key: "eventSwap",
    fr: "échange {card} et {other} entre {target} et {player}",
    en: "swaps {card} and {other} between {target} and {player}",
    es: "intercambia {card} y {other} entre {target} y {player}",
    de: "tauscht {card} und {other} zwischen {target} und {player}",
  },
  { key: "eventRemove", fr: "fait défausser {card} à {target}", en: "makes {target} discard {card}", es: "hace descartar {card} a {target}", de: "lässt {target} {card} ablegen" },
  { key: "eventUnlucky", fr: "défausse {card} à cause de {other}", en: "discards {card} because of {other}", es: "descarta {card} por {other}", de: "legt {card} wegen {other} ab" },
  { key: "eventDiscarded", fr: "défausse {card}", en: "discards {card}", es: "descarta {card}", de: "legt {card} ab" },
  {
    key: "eventReshuffle",
    fr: "mélange la défausse en une nouvelle pioche",
    en: "shuffles the discard into a new deck",
    es: "baraja el descarte en un mazo nuevo",
    de: "mischt den Ablagestapel zu einem neuen Stapel",
  },
  { key: "eventFlip7", fr: "réussit un Flip 7 !", en: "makes a Flip 7!", es: "¡logra un Flip 7!", de: "schafft ein Flip 7!" },
  { key: "eventEnd", fr: "termine la manche", en: "ends the round", es: "termina la ronda", de: "beendet die Runde" },
  { key: "eventOver", fr: "termine la partie", en: "ends the game", es: "termina la partida", de: "beendet das Spiel" },
  { key: "momentPlay", fr: "{player} te donne {card}", en: "{player} gives you {card}", es: "{player} te da {card}", de: "{player} gibt dir {card}" },
  { key: "momentSteal", fr: "{player} te vole {card}", en: "{player} steals {card} from you", es: "{player} te roba {card}", de: "{player} klaut dir {card}" },
  { key: "momentSwap", fr: "{player} échange une de tes cartes", en: "{player} swaps one of your cards", es: "{player} intercambia una de tus cartas", de: "{player} tauscht eine deiner Karten" },
  { key: "momentRemove", fr: "{player} te fait défausser {card}", en: "{player} makes you discard {card}", es: "{player} te hace descartar {card}", de: "{player} lässt dich {card} ablegen" },
]

/**
 * The sentences that crown the winner of a table, one is read when a game ends: the shared `victoryPhrases` of `texts` (a `localeStringList`, the phrases of a language kept or filled together), five in each language, in the shape of Flip 7's.
 * `{pseudo}` is the winner and `{points}` their total, the way the Copy page names them, and each sentence says both. The announcement of the end shows the words before `{pseudo}` and writes the winner and their points in the line under them
 * (`winnerAnnouncement` of core), so no sentence starts with `{pseudo}` and `{points}` comes after it. They play on this game's own cards, the ones a player plays on the others (the Steal, the Swap, the Discard, Flip Four, Just One More), and on
 * the vengeance of its name, in the words of the board: English and French name the cards as their booklets do (Steal, Vol; Flip Four, Quatre à la suite; Just One More, Juste une dernière), Spanish and German say what the cards do with the
 * board's verbs (robar, intercambiar, descartar, una última; stehlen, tauschen, ablegen, noch eine letzte) and name no card. The Spanish and the German are written to read, for the owner to check
 * in the Studio.
 */
export const VICTORY_PHRASES = {
  fr: [
    "Douce vengeance : la partie revient à {pseudo} ({points} pts)",
    "Pas un Vol pour rien : bien joué, {pseudo} ({points} pts)",
    "Quatre à la suite pour les autres, la victoire pour {pseudo} ({points} pts)",
    "Juste une dernière pour les rivaux, et juste assez pour {pseudo} ({points} pts)",
    "Ni un Échange ni une Défausse n’ont pu arrêter {pseudo} ({points} pts)",
  ],
  en: [
    "Vengeance is sweet: the game goes to {pseudo} ({points} pts)",
    "Not one Steal went to waste: well played, {pseudo} ({points} pts)",
    "A Flip Four for the others, the win for {pseudo} ({points} pts)",
    "Just One More for the rivals, and just enough for {pseudo} ({points} pts)",
    "Neither a Swap nor a Discard could stop {pseudo} ({points} pts)",
  ],
  es: [
    "La venganza es dulce: la partida es para {pseudo} ({points} pts)",
    "Ningún robo fue en vano: bien jugado, {pseudo} ({points} pts)",
    "Cuatro cartas seguidas para los demás, la victoria para {pseudo} ({points} pts)",
    "Una última para los rivales, y la última palabra para {pseudo} ({points} pts)",
    "Ni un intercambio ni un descarte pudieron frenar a {pseudo} ({points} pts)",
  ],
  de: [
    "Rache ist süß: Die Partie gewinnt {pseudo} ({points} Pkt.)",
    "Kein Diebstahl war umsonst: Gut gespielt, {pseudo} ({points} Pkt.)",
    "Vier Karten am Stück für die anderen, der Sieg für {pseudo} ({points} Pkt.)",
    "Noch eine letzte für die Gegner, das letzte Wort für {pseudo} ({points} Pkt.)",
    "Allem Tauschen und Ablegen zum Trotz: Ganz vorn liegt {pseudo} ({points} Pkt.)",
  ],
} satisfies Record<LanguageId, string[]>

/**
 * The part of the shared `texts` document that the seed fills: the victory phrases, the engine's words, the messages of the game's own error codes (one keyed item each, the `_key` the Copy page writes) and the words of the board (one
 * `localeString` each, under the name of its field), so that the seed adds the ones Sanity lacks and keeps the ones edited in the Studio. Everything else of Copy (the interface labels, the messages of the shared codes, which the platform words) is
 * set in the Studio and left alone.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    victoryPhrases: { _type: "localeStringList", fr: [...VICTORY_PHRASES.fr], en: [...VICTORY_PHRASES.en], es: [...VICTORY_PHRASES.es], de: [...VICTORY_PHRASES.de] },
    errorMessages: ERROR_MESSAGES.map(({ code, ...words }) => ({ _key: code, _type: "errorMessage", code, message: localeString(words) })),
    engineTexts: ENGINE_TEXTS.map(({ key, ...words }) => ({ _key: engineTextKey(key), _type: "engineText", key, text: localeText(words) })),
    ...Object.fromEntries(BOARD_WORDS.map(({ key, ...words }) => [key, localeString(words)])),
  }
}
