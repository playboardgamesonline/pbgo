import type { SeedDoc } from "@pbgo/content-kit"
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
 * booklet's, French a DRAFT for the owner to read (the owner's material has no French rulebook); Spanish and German have no source and stay empty, as for the names of the cards.
 * - `score.bids`, the bid points over the game: the column of the score sheet, "Bid Points" (p. 14).
 * - `score.bonus`, the bonus points scored over the game: the booklet's heading, "Bonus Points" (p. 13).
 * - `score.made`, the rounds whose bid was made exactly: put together from the booklet's words (p. 12: "Points are earned only if a player bids correctly"; p. 13: "if the player gets their bid").
 */
export const ENGINE_TEXTS: (Word & { key: string })[] = [
  { key: "score.bids", en: "Bid points", fr: "Points de pari" },
  { key: "score.bonus", en: "Bonus points", fr: "Points bonus" },
  { key: "score.made", en: "Bids made", fr: "Paris réussis" },
]

/**
 * The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the refusals only Skull King can explain, the others being worded by the platform. `parity/engine.test.ts` keeps this list equal to `ERROR_CODES` and to the
 * engine's own codes. The English is the sentence of the booklet that states the rule broken (p. 7, "Playing"), the French a DRAFT for the owner to read. A player only meets one through a screen
 * that is out of date, since the board offers only the cards the engine lets them play (`me.playable`).
 */
export const ERROR_MESSAGES: (Word & { code: string })[] = [
  {
    code: "MUST_FOLLOW_SUIT",
    en: "If a suited card (numbered) is led, and players want to play a suited card, they must play the same suit, if they have it.",
    fr: "Si une carte de couleur (numérotée) mène le pli et que vous voulez jouer une carte de couleur, vous devez jouer la même couleur si vous en avez une.",
  },
]

/**
 * The words of the board: the fields of the "Board" tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts`, which `board-words.test.ts` keeps equal to this list and to the Studio). The `{placeholders}` are filled in by the board: `{number}` is a round or the
 * number of a card, `{count}` the rounds of a game, the cards dealt or a bid, `{suit}` the name of a suit, `{card}` the name of a card, `{points}` the points of a round with their sign, `{player}` Graybeard's ghost, `{players}` and `{winners}` names of players,
 * `{bids}` and `{scores}` the players with their bids or their points. The board speaks to a player as "tu", like the prompts of the other games. English follows the booklet's words (a round, a trick, a bid, the lead suit, the Tigress played as a Pirate or
 * as an Escape, "Yo-ho-ho!" when the bids are shown, p. 6; Graybeard's ghost, p. 15); French is a DRAFT for the owner to read, the owner's material having no French rulebook. Spanish and German have no source and stay empty.
 */
export const BOARD_WORDS: (Word & { key: string })[] = [
  { key: "start", en: "Win exactly the tricks you bid!", fr: "Gagne exactement les plis que tu annonces !" },
  { key: "roundNumber", en: "Round {number}", fr: "Manche {number}" },
  { key: "extraRound", en: "Tie-break round {number}", fr: "Manche de départage {number}" },
  { key: "bidsShown", en: "Yo-ho-ho!", fr: "Yo-ho-ho !" },
  { key: "roundOf", en: "Round {number} of {count}", fr: "Manche {number} sur {count}" },
  { key: "bidPick", en: "Press the number of tricks you will win (0 to {count})", fr: "Touche le nombre de plis que tu vas gagner (0 à {count})" },
  { key: "bidChange", en: "You bid {count}: press another number to change it", fr: "Tu as annoncé {count} : touche un autre nombre pour changer" },
  { key: "playCard", en: "Play a card", fr: "Joue une carte" },
  { key: "followSuit", en: "Play a card (lead suit: {suit})", fr: "Joue une carte (couleur demandée : {suit})" },
  { key: "bidStatus", en: "Bid {count}", fr: "Annonce {count}" },
  { key: "roundPoints", en: "{points} this round", fr: "{points} cette manche" },
  { key: "tigressHint", en: "Play her as a Pirate or as an Escape", fr: "Joue-la comme Pirate ou comme Fuite" },
  { key: "asPirate", en: "As a Pirate", fr: "Comme Pirate" },
  { key: "asEscape", en: "As an Escape", fr: "Comme Fuite" },
  { key: "bidNumber", en: "Bid {count}", fr: "Annoncer {count}" },
  { key: "playNamed", en: "Play {card}", fr: "Jouer {card}" },
  { key: "cardName", en: "{suit} {number}", fr: "{number} de {suit}" },
  { key: "ghost", en: "Graybeard’s ghost", fr: "Le fantôme de Barbe-Grise" },
  { key: "eventRound", en: "Deals round {number}: {count} cards each", fr: "Distribue la manche {number} : {count} cartes chacun" },
  { key: "eventBid", en: "Bids {count}", fr: "Annonce {count}" },
  { key: "eventBidHidden", en: "Has bid", fr: "A annoncé" },
  { key: "eventBids", en: "Bids shown: {bids}", fr: "Annonces révélées : {bids}" },
  { key: "eventPlay", en: "Plays {card}", fr: "Joue {card}" },
  { key: "eventTigressPirate", en: "Plays {card} as a Pirate", fr: "Joue {card} comme Pirate" },
  { key: "eventTigressEscape", en: "Plays {card} as an Escape", fr: "Joue {card} comme Fuite" },
  { key: "eventGhostPlay", en: "{player} turns over {card}", fr: "{player} retourne {card}" },
  { key: "eventTrick", en: "Wins the trick with {card}", fr: "Remporte le pli avec {card}" },
  { key: "eventGhostTrick", en: "{player} wins the trick with {card}", fr: "{player} remporte le pli avec {card}" },
  { key: "eventScored", en: "Round {number} scored: {scores}", fr: "Manche {number} comptée : {scores}" },
  { key: "eventTie", en: "Tied for the lead ({players}): one more round", fr: "Égalité en tête ({players}) : une manche de plus" },
  { key: "eventOver", en: "Game won by {winners}", fr: "Partie gagnée par {winners}" },
]

/**
 * The sentence that crowns the winner of a table, read when a game ends: the shared `victoryPhrases` of `texts` (a `localeStringList`), one in English and one in French, which is all the game needs: more can be added in the Studio. `{pseudo}` is the
 * winner and `{points}` their total, the way the Copy page names them. The announcement of the end of the game shows what comes before `{pseudo}` and puts the winner and their points in its subtitle, so the sentence leads to the name. It says what the
 * booklet says, the highest score wins (p. 11). English and a French DRAFT for the owner to read; Spanish and German stay empty (the English is shown).
 */
export const VICTORY_PHRASES: Record<keyof Word, string[]> = {
  en: ["The highest score wins, and this time it’s {pseudo} ({points} pts)"],
  fr: ["Le plus haut score l’emporte, et cette fois c’est {pseudo} ({points} pts)"],
}

/**
 * The part of the shared `texts` document that the seed fills: the messages of the game's own error codes and the engine's words, one keyed item each (the `_key` the Copy page writes), the words of the board, one `localeString` each under the name of
 * its field, and the victory phrase, so that the seed adds the ones Sanity lacks and keeps the ones edited in the Studio. Everything else of Copy (the interface labels, the messages of the shared codes, which the platform words) is set in the Studio and
 * left alone. The content kit's builders refuse an empty language, so a text is written by hand, without its Spanish and German.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    victoryPhrases: { _type: "localeStringList", en: [...VICTORY_PHRASES.en], fr: [...VICTORY_PHRASES.fr] },
    errorMessages: ERROR_MESSAGES.map(({ code, en, fr }) => ({ _key: code, _type: "errorMessage", code, message: { _type: "localeString", en, fr } })),
    engineTexts: ENGINE_TEXTS.map(({ key, en, fr }) => ({ _key: engineTextKey(key), _type: "engineText", key, text: { _type: "localeText", en, fr } })),
    ...Object.fromEntries(BOARD_WORDS.map(({ key, en, fr }) => [key, { _type: "localeString", en, fr }])),
  }
}
