import type { Localized, SeedDoc } from "@pbgo/content-kit"
import { localeString, localeText } from "@pbgo/content-kit"

export const TEXTS_ID = "texts"

/** A text of the game in the four languages of the games. */
export type Word = Localized

/**
 * The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (`core/server/settings.ts`: every character outside letters, digits, `_` and `-` becomes `_`). A seed that wrote another
 * one would add each text a second time to a list the Copy page had already saved, since the merge pairs the items by `_key`.
 */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/**
 * The words the engine names by key instead of carrying them (docs/engine/01-the-game/07-parameters.md): the option of the Mission cards (its label, its help and its three choices) and the three lines of a
 * player's score on the end screen (`SCORE_LINES`). `parity/engine.test.ts` keeps this list equal to what `engineTextKeys(GAME)` asks, in its order. English and French are the ones the engine's plan wrote
 * (games/pili-pili/CLAUDE.md, "Words"), in the booklet's words; Spanish and German are the content agent's, for the owner to read.
 */
export const ENGINE_TEXTS: (Word & { key: string })[] = [
  { key: "option.missions.label", en: "Missions", fr: "Missions", es: "Misiones", de: "Missionen" },
  { key: "option.missions.choice.all", en: "All", fr: "Toutes", es: "Todas", de: "Alle" },
  { key: "option.missions.choice.standard", en: "Standard", fr: "Standard", es: "Estándar", de: "Standard" },
  { key: "option.missions.choice.none", en: "None", fr: "Aucune", es: "Ninguna", de: "Keine" },
  { key: "score.missed", en: "Tricks missed", fr: "Plis ratés", es: "Bazas falladas", de: "Verfehlte Stiche" },
  { key: "score.missions", en: "Mission Pilis", fr: "Pilis des missions", es: "Pilis de las misiones", de: "Pilis der Missionen" },
  { key: "score.made", en: "Bets made", fr: "Paris réussis", es: "Apuestas acertadas", de: "Getroffene Vorhersagen" },
  {
    key: "option.missions.help",
    en: "Every Mission card, the standard ones only, or none: five cards each round, as in the booklet’s first game.",
    fr: "Toutes les cartes Mission, les standard seulement, ou aucune : cinq cartes à chaque manche, comme la première partie du livret.",
    es: "Todas las cartas Misión, solo las estándar o ninguna: cinco cartas en cada ronda, como en la primera partida del reglamento.",
    de: "Alle Missionskarten, nur die Standardkarten oder keine: fünf Karten pro Runde, wie in der ersten Partie der Anleitung.",
  },
]

/**
 * The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the refusals only Pili Pili can explain, the others being worded by the platform. `parity/engine.test.ts` keeps this list
 * equal to `ERROR_CODES`. English and French are the engine's plan's (the rules of pp. 4, 14, 18 and 19); Spanish and German are the content agent's, for the owner to read.
 */
export const ERROR_MESSAGES: (Word & { code: string })[] = [
  {
    code: "BET_TOTAL",
    en: "The bets may not add up to the number of tricks.",
    fr: "Le total des paris ne peut pas être égal au nombre de plis.",
    es: "La suma de las apuestas no puede ser igual al número de bazas.",
    de: "Die Summe der Vorhersagen darf nicht der Zahl der Stiche entsprechen.",
  },
  { code: "BET_FORBIDDEN", en: "The mission forbids that bet.", fr: "La mission interdit ce pari.", es: "La misión prohíbe esta apuesta.", de: "Die Mission verbietet diese Vorhersage." },
  {
    code: "BET_COPY",
    en: "You can’t bet the same as the player before you.",
    fr: "Vous ne pouvez pas parier comme le joueur précédent.",
    es: "No puedes apostar lo mismo que el jugador anterior.",
    de: "Du darfst nicht dasselbe vorhersagen wie der Spieler vor dir.",
  },
  {
    code: "HIGHEST_OR_LOWEST",
    en: "Play the highest or the lowest card of your hand.",
    fr: "Jouez la carte la plus haute ou la plus basse de votre main.",
    es: "Juega la carta más alta o la más baja de tu mano.",
    de: "Spiel die höchste oder die niedrigste Karte deiner Hand.",
  },
]

/**
 * The words of the board: the fields of the "Board" tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts`, which `board-words.test.ts` keeps equal to this list and to the Studio). The `{placeholders}` are filled
 * in by the board: `{number}` a round or the number of a card, `{count}` a number of Pilis, of cards, of tricks or a bet, `{bet}` and `{tricks}` a player's bet and the tricks they won, `{card}` the name of a
 * card, `{cards}` the names of the cards passed or swapped (empty for a player who may not see them), `{value}` the value given to the Joker, `{mission}` the name of a Mission card, `{player}`, `{partner}`,
 * `{players}` and `{winners}` names of players, `{pilis}` the players with what a round gave them. The board speaks to a player as "tu", "tú" and "du", like the prompts of the other games. English follows the
 * booklet's words (a round, a trick, a bet, a Pili, the Joker); the four languages are the content agent's, French in the booklet's words (manche, pli, pari), Spanish (ronda, baza, apuesta, comodín) and
 * German (Runde, Stich, Vorhersage) in the words of the booklet's own Spanish and German pages, all for the owner to read.
 */
export const BOARD_WORDS: (Word & { key: string })[] = [
  { key: "start", en: "Win exactly the tricks you bet!", fr: "Remporte exactement les plis que tu paries !", es: "¡Gana exactamente las bazas que apuestas!", de: "Mach genau die Stiche, die du vorhersagst!" },
  { key: "roundNumber", en: "Round {number}", fr: "Manche {number}", es: "Ronda {number}", de: "Runde {number}" },
  { key: "pilisLimit", en: "{count} Pilis end the game", fr: "{count} Pilis terminent la partie", es: "{count} Pilis terminan la partida", de: "{count} Pilis beenden das Spiel" },
  { key: "pilis", en: "Pilis: {count}", fr: "Pilis : {count}", es: "Pilis: {count}", de: "Pilis: {count}" },
  { key: "betStatus", en: "Bet {bet} · won {tricks}", fr: "Pari {bet} · fait {tricks}", es: "Apuesta {bet} · ganadas {tricks}", de: "Vorhersage {bet} · Stiche {tricks}" },
  { key: "roundPilis", en: "{count} Pilis this round", fr: "{count} Pilis cette manche", es: "{count} Pilis esta ronda", de: "{count} Pilis diese Runde" },
  { key: "joker", en: "the Joker", fr: "le Joker", es: "el comodín", de: "Joker" },
  { key: "bet", en: "Bet", fr: "Parier", es: "Apostar", de: "Vorhersagen" },
  { key: "betTitle", en: "Your bet", fr: "Ton pari", es: "Tu apuesta", de: "Deine Vorhersage" },
  { key: "betDescription", en: "How many of the {count} tricks will you win?", fr: "Combien des {count} plis vas-tu remporter ?", es: "¿Cuántas de las {count} bazas vas a ganar?", de: "Wie viele der {count} Stiche machst du?" },
  { key: "jokerTitle", en: "The Joker’s value", fr: "Valeur du Joker", es: "Valor del comodín", de: "Wert des Jokers" },
  { key: "jokerDescription", en: "Give it any value from 0 to 56.", fr: "Donne-lui une valeur de 0 à 56.", es: "Dale un valor de 0 a 56.", de: "Gib ihm einen Wert von 0 bis 56." },
  { key: "play", en: "Play", fr: "Jouer", es: "Jugar", de: "Spielen" },
  { key: "promptBet", en: "Bet the tricks you will win", fr: "Parie sur les plis que tu vas remporter", es: "Apuesta las bazas que vas a ganar", de: "Sag vorher, wie viele Stiche du machst" },
  { key: "promptPlay", en: "Play a card", fr: "Joue une carte", es: "Juega una carta", de: "Spiel eine Karte" },
  { key: "promptPass", en: "Pick the cards to pass ({count})", fr: "Choisis les cartes à passer ({count})", es: "Elige las cartas que pasas ({count})", de: "Wähle die Karten zum Weitergeben ({count})" },
  { key: "promptPartner", en: "Pick your partner", fr: "Choisis ton partenaire", es: "Elige a tu compañero", de: "Wähle deinen Partner" },
  { key: "promptPick", en: "Pick a player to swap a card with", fr: "Choisis avec qui échanger une carte", es: "Elige con quién intercambiar una carta", de: "Wähle, mit wem du eine Karte tauschst" },
  { key: "promptGive", en: "Pick the card you give", fr: "Choisis la carte que tu donnes", es: "Elige la carta que das", de: "Wähle die Karte, die du abgibst" },
  { key: "cardName", en: "the {number}", fr: "le {number}", es: "el {number}", de: "{number}" },
  { key: "playNamed", en: "Play {card}", fr: "Jouer {card}", es: "Jugar {card}", de: "{card} spielen" },
  { key: "playHere", en: "Play the card here", fr: "Jouer la carte ici", es: "Jugar la carta aquí", de: "Karte hier spielen" },
  { key: "givePlayer", en: "Give to {player}", fr: "Donner à {player}", es: "Dar a {player}", de: "An {player} geben" },
  { key: "pickPlayer", en: "Pick {player}", fr: "Choisir {player}", es: "Elegir a {player}", de: "{player} wählen" },
  { key: "momentPassed", en: "{player} passes cards to you", fr: "{player} te passe des cartes", es: "{player} te pasa cartas", de: "{player} gibt dir Karten weiter" },
  { key: "momentPicked", en: "{player} picks you to swap a card", fr: "{player} te choisit pour échanger une carte", es: "{player} te elige para intercambiar una carta", de: "{player} wählt dich zum Kartentausch" },
  { key: "momentSwapped", en: "{player} gives you this card", fr: "{player} te donne cette carte", es: "{player} te da esta carta", de: "{player} gibt dir diese Karte" },
  { key: "momentPartner", en: "{player} picks you as partner", fr: "{player} te choisit comme partenaire", es: "{player} te elige como compañero", de: "{player} wählt dich als Partner" },
  { key: "eventRound", en: "Deals round {number}: {count} cards, {mission}", fr: "Distribue la manche {number} : {count} cartes, {mission}", es: "Reparte la ronda {number}: {count} cartas, {mission}", de: "Gibt Runde {number}: {count} Karten, {mission}" },
  { key: "eventRoundPlain", en: "Deals round {number}: {count} cards", fr: "Distribue la manche {number} : {count} cartes", es: "Reparte la ronda {number}: {count} cartas", de: "Gibt Runde {number}: {count} Karten" },
  { key: "eventHidden", en: "The hands are hidden", fr: "Les mains sont cachées", es: "Las manos quedan ocultas", de: "Die Hände sind verdeckt" },
  { key: "eventBet", en: "Bets {count}", fr: "Parie {count}", es: "Apuesta {count}", de: "Sagt {count} vorher" },
  { key: "eventPassed", en: "Passes {count} card(s) to {player} {cards}", fr: "Passe {count} carte(s) à {player} {cards}", es: "Pasa {count} carta(s) a {player} {cards}", de: "Gibt {player} {count} Karte(n) {cards}" },
  { key: "eventDrawn", en: "Draws one more card {card}", fr: "Pioche une carte de plus {card}", es: "Roba una carta más {card}", de: "Zieht eine Karte mehr {card}" },
  { key: "eventChose", en: "Has chosen", fr: "A choisi", es: "Ha elegido", de: "Hat gewählt" },
  { key: "eventPartner", en: "{player} picks {partner}", fr: "{player} choisit {partner}", es: "{player} elige a {partner}", de: "{player} wählt {partner}" },
  { key: "eventPlay", en: "Plays {card}", fr: "Joue {card}", es: "Juega {card}", de: "Spielt {card}" },
  { key: "eventPlayJoker", en: "Plays {card} as {value}", fr: "Joue {card} comme {value}", es: "Juega {card} como {value}", de: "Spielt {card} als {value}" },
  { key: "eventTrick", en: "Wins the trick with {card}", fr: "Remporte le pli avec {card}", es: "Gana la baza con {card}", de: "Gewinnt den Stich mit {card}" },
  { key: "eventHot", en: "Wins a hot trick with {card}: one Pili", fr: "Remporte un pli chaud avec {card} : un Pili", es: "Gana una baza picante con {card}: un Pili", de: "Gewinnt einen heißen Stich mit {card}: ein Pili" },
  { key: "eventSwap", en: "Swaps a card with {player}", fr: "Échange une carte avec {player}", es: "Intercambia una carta con {player}", de: "Tauscht eine Karte mit {player}" },
  { key: "eventSwapped", en: "{players} swap a card {cards}", fr: "{players} échangent une carte {cards}", es: "{players} intercambian una carta {cards}", de: "{players} tauschen eine Karte {cards}" },
  { key: "eventScored", en: "Round {number} scored: {pilis}", fr: "Manche {number} comptée : {pilis}", es: "Ronda {number} contada: {pilis}", de: "Runde {number} gewertet: {pilis}" },
  { key: "eventOver", en: "Game won by {winners}", fr: "Partie gagnée par {winners}", es: "Partida ganada por {winners}", de: "Spiel gewonnen von {winners}" },
]

/**
 * The sentences that crown the winner of a table: the shared `victoryPhrases` of `texts` (a `localeStringList`), one per language, more being added in the Studio. `{pseudo}` is the winner, the way the Copy
 * page names it; the announcement shows what comes before it and puts the winner in its subtitle, so the sentence leads to the name. It says what the booklet says: the fewest Pilis win (p. 5). No `{points}`:
 * a Pili is a penalty, not a score. The content agent's, in the four languages, for the owner to read.
 */
export const VICTORY_PHRASES: Record<keyof Word, string[]> = {
  en: ["The fewest Pilis win, and the coolest head at the table is {pseudo}"],
  fr: ["Le moins de Pilis l’emporte, et la tête la plus froide de la table est {pseudo}"],
  es: ["Gana quien tiene menos Pilis, y la cabeza más fría de la mesa es {pseudo}"],
  de: ["Die wenigsten Pilis gewinnen, und den kühlsten Kopf am Tisch hat {pseudo}"],
}

/**
 * The part of the shared `texts` document that the seed fills: the messages of the game's own error codes and the engine's words, one keyed item each (the `_key` the Copy page writes), the words of the board,
 * one `localeString` each under the name of its field, and the victory phrase, so that the seed adds the ones Sanity lacks and keeps the ones edited in the Studio. Everything else of Copy (the interface
 * labels, the messages of the shared codes, which the platform words) is set in the Studio and left alone.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    victoryPhrases: { _type: "localeStringList", ...VICTORY_PHRASES },
    errorMessages: ERROR_MESSAGES.map(({ code, ...text }) => ({ _key: code, _type: "errorMessage", code, message: localeString(text) })),
    engineTexts: ENGINE_TEXTS.map(({ key, ...text }) => ({ _key: engineTextKey(key), _type: "engineText", key, text: localeText(text) })),
    ...Object.fromEntries(BOARD_WORDS.map(({ key, ...text }) => [key, localeString(text)])),
  }
}
