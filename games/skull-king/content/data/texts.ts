import { localeString, localeText, type SeedDoc } from "@pbgo/content-kit"
import type { Word } from "./names.ts"

export const TEXTS_ID = "texts"

/**
 * The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (`core/server/settings.ts`: every character outside letters, digits, `_` and `-` becomes `_`). A seed that wrote another
 * one would add each text a second time to a list the Copy page had already saved, since the merge pairs the items by `_key`.
 */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/**
 * The words the engine names by key instead of carrying them (docs/engine/01-the-game/07-parameters.md, "The words of options and scores"): the game has no option, so only the three lines of the score of a
 * player on the end screen, listed in `scoreLines` of `GAME` (`score.<line>`, the engine's reading 12). `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine. English is the
 * booklet's, the other languages are translated for the game (names.ts).
 * - `score.bids`, the bid points over the game: the column of the score sheet, "Bid Points" (p. 14).
 * - `score.bonus`, the bonus points scored over the game: the booklet's heading, "Bonus Points" (p. 13).
 * - `score.made`, the rounds whose bid was made exactly: put together from the booklet's words (p. 12: "Points are earned only if a player bids correctly"; p. 13: "if the player gets their bid").
 */
export const ENGINE_TEXTS: (Word & { key: string })[] = [
  { key: "score.bids", en: "Bid points", fr: "Points d’annonce", es: "Puntos de apuesta", de: "Ansagepunkte" },
  { key: "score.bonus", en: "Bonus points", fr: "Points bonus", es: "Puntos extra", de: "Bonuspunkte" },
  { key: "score.made", en: "Bids made", fr: "Annonces réussies", es: "Apuestas cumplidas", de: "Erfüllte Ansagen" },
]

/**
 * The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the refusals only Skull King can explain, the others being worded by the platform. `parity/engine.test.ts` keeps this list equal to `ERROR_CODES` and to the
 * engine's own codes. It says the rule broken (p. 7, "Playing") and what can be played instead. A player only meets one through a screen
 * that is out of date, since the board offers only the cards the engine lets them play (`me.playable`).
 */
export const ERROR_MESSAGES: (Word & { code: string })[] = [
  {
    code: "MUST_FOLLOW_SUIT",
    en: "You hold the lead suit: play a card of that suit or a special card.",
    fr: "Tu as la couleur demandée : joue une carte de cette couleur ou une carte spéciale.",
    es: "Tienes el palo de salida: juega una carta de ese palo o una carta especial.",
    de: "Du hast die angespielte Farbe: Spiele eine Karte dieser Farbe oder eine Sonderkarte.",
  },
]

/**
 * The words of the board: the fields of the "Board" tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts`, which `board-words.test.ts` keeps equal to this list and to the Studio). The `{placeholders}` are filled in by the board: `{number}` is a round or the
 * number of a card, `{count}` the rounds of a game, the cards dealt or a bid, `{tricks}` the tricks a player took, `{suit}` the name of a suit, `{card}` the name of a card, `{points}` the points of a round with their sign, `{player}` Graybeard's ghost, `{players}` and `{winners}` names of players,
 * `{bids}` and `{scores}` the players with their bids or their points. The board speaks to a player as "tu", like the prompts of the other games. English follows the booklet's words (a round, a trick, a bid, the lead suit, the Tigress played as a Pirate or
 * as an Escape, "Yo-ho-ho!" when the bids are shown, p. 6; Graybeard's ghost, p. 15, whose plate has the room for his name alone).
 * The other languages keep one word for each thing: a bid is "annonce", "apuesta", "Ansage", a trick "pli", "baza", "Stich", a round "manche", "ronda", "Runde", in the German words of Schmidt Spiele's edition.
 */
export const BOARD_WORDS: (Word & { key: string })[] = [
  { key: "start", en: "Win exactly the tricks you bid!", fr: "Gagne exactement les plis que tu annonces !", es: "¡Gana exactamente las bazas que apuestes!", de: "Gewinne genau die Stiche, die du ansagst!" },
  { key: "roundNumber", en: "Round {number}", fr: "Manche {number}", es: "Ronda {number}", de: "Runde {number}" },
  { key: "extraRound", en: "Tie-break round {number}", fr: "Manche de départage {number}", es: "Ronda de desempate {number}", de: "Entscheidungsrunde {number}" },
  { key: "bidsShown", en: "Yo-ho-ho!", fr: "Yo-ho-ho !", es: "¡Yo-ho-ho!", de: "Yo-ho-ho!" },
  { key: "roundOf", en: "Round {number} of {count}", fr: "Manche {number} sur {count}", es: "Ronda {number} de {count}", de: "Runde {number} von {count}" },
  { key: "bidPick", en: "Press the number of tricks you will win (0 to {count})", fr: "Touche le nombre de plis que tu vas gagner (0 à {count})", es: "Pulsa cuántas bazas vas a ganar (de 0 a {count})", de: "Tippe an, wie viele Stiche du machst (0 bis {count})" },
  { key: "bidChange", en: "You bid {count}: press another number to change it", fr: "Tu as annoncé {count} : touche un autre nombre pour changer", es: "Has apostado {count}: pulsa otro número para cambiar", de: "Du hast {count} angesagt: Tippe zum Ändern auf eine Zahl" },
  { key: "playCard", en: "Play a card", fr: "Joue une carte", es: "Juega una carta", de: "Spiele eine Karte" },
  { key: "followSuit", en: "Play a card (lead suit: {suit})", fr: "Joue une carte (couleur demandée : {suit})", es: "Juega una carta (palo de salida: {suit})", de: "Spiele eine Karte (angespielt: {suit})" },
  { key: "bidStatus", en: "Bid {count}", fr: "Annonce {count}", es: "Apuesta {count}", de: "Ansage {count}" },
  { key: "tricksStatus", en: "Tricks {tricks}/{count}", fr: "Plis {tricks}/{count}", es: "Bazas {tricks}/{count}", de: "Stiche {tricks}/{count}" },
  { key: "roundPoints", en: "{points} this round", fr: "{points} cette manche", es: "{points} esta ronda", de: "{points} diese Runde" },
  { key: "tigressHint", en: "Play her as a Pirate or as an Escape", fr: "Joue-la comme Pirate ou comme Fuite", es: "Juégala como Pirata o como Huida", de: "Spiele sie als Pirat oder als Flucht" },
  { key: "asPirate", en: "As a Pirate", fr: "Comme Pirate", es: "Como Pirata", de: "Als Pirat" },
  { key: "asEscape", en: "As an Escape", fr: "Comme Fuite", es: "Como Huida", de: "Als Flucht" },
  { key: "bidNumber", en: "Bid {count}", fr: "Annoncer {count}", es: "Apostar {count}", de: "{count} ansagen" },
  { key: "playNamed", en: "Play {card}", fr: "Jouer {card}", es: "Jugar {card}", de: "{card} spielen" },
  { key: "cardName", en: "{suit} {number}", fr: "{suit} {number}", es: "{suit} {number}", de: "{suit} {number}" },
  { key: "ghost", en: "Graybeard", fr: "Barbe-Grise", es: "Barbagris", de: "Graubart" },
  { key: "eventRound", en: "Deals round {number} (cards: {count})", fr: "Distribue la manche {number} (cartes : {count})", es: "Reparte la ronda {number} (cartas: {count})", de: "Gibt Runde {number} (Karten: {count})" },
  { key: "eventBid", en: "Bids {count}", fr: "Annonce {count}", es: "Apuesta {count}", de: "Sagt {count} an" },
  { key: "eventBidHidden", en: "Has bid", fr: "A annoncé", es: "Ha apostado", de: "Hat angesagt" },
  { key: "eventBids", en: "Bids shown: {bids}", fr: "Annonces révélées : {bids}", es: "Apuestas reveladas: {bids}", de: "Ansagen aufgedeckt: {bids}" },
  { key: "eventPlay", en: "Plays {card}", fr: "Joue {card}", es: "Juega {card}", de: "Spielt {card}" },
  { key: "eventTigressPirate", en: "Plays {card} as a Pirate", fr: "Joue {card} comme Pirate", es: "Juega {card} como Pirata", de: "Spielt {card} als Pirat" },
  { key: "eventTigressEscape", en: "Plays {card} as an Escape", fr: "Joue {card} comme Fuite", es: "Juega {card} como Huida", de: "Spielt {card} als Flucht" },
  { key: "eventGhostPlay", en: "{player} turns over {card}", fr: "{player} retourne {card}", es: "{player} descubre {card}", de: "{player} deckt {card} auf" },
  { key: "eventTrick", en: "Wins the trick with {card}", fr: "Remporte le pli avec {card}", es: "Gana la baza con {card}", de: "Gewinnt den Stich mit {card}" },
  { key: "eventGhostTrick", en: "{player} wins the trick with {card}", fr: "{player} remporte le pli avec {card}", es: "{player} gana la baza con {card}", de: "{player} gewinnt den Stich mit {card}" },
  { key: "eventScored", en: "Round {number} scored: {scores}", fr: "Manche {number} comptée : {scores}", es: "Ronda {number} puntuada: {scores}", de: "Runde {number} gewertet: {scores}" },
  { key: "eventTie", en: "Tied for the lead ({players}): one more round", fr: "Égalité en tête ({players}) : une manche de plus", es: "Empate en cabeza ({players}): una ronda más", de: "Gleichstand an der Spitze ({players}): noch eine Runde" },
  { key: "eventOver", en: "Game won by {winners}", fr: "Partie gagnée par {winners}", es: "Partida ganada por {winners}", de: "Spiel gewonnen von {winners}" },
]

/**
 * The sentence that crowns the winner of a table, read when a game ends: the shared `victoryPhrases` of `texts` (a `localeStringList`), one in each language, which is all the game needs: more can be added in the Studio. `{pseudo}` is the
 * winner and `{points}` their total, the way the Copy page names them. The announcement of the end of the game shows what comes before `{pseudo}` and puts the winner and their points in its subtitle, so the sentence leads to the name. It says what the
 * booklet says, the highest score wins (p. 11).
 */
export const VICTORY_PHRASES: Record<keyof Word, string[]> = {
  en: ["The highest score wins, and this time it’s {pseudo} ({points} pts)"],
  fr: ["Le plus haut score l’emporte, et cette fois c’est {pseudo} ({points} pts)"],
  es: ["La puntuación más alta gana, y esta vez es la de {pseudo} ({points} pts)"],
  de: ["Die höchste Punktzahl gewinnt, und diesmal ist es {pseudo} ({points} Pkt.)"],
}

/**
 * The part of the shared `texts` document that the seed fills: the messages of the game's own error codes and the engine's words, one keyed item each (the `_key` the Copy page writes), the words of the board, one `localeString` each under the name of
 * its field, and the victory phrase, so that the seed adds the ones Sanity lacks and keeps the ones edited in the Studio. Everything else of Copy (the interface labels, the messages of the shared codes, which the platform words) is set in the Studio and
 * left alone.
 */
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
