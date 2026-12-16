import type { SeedDoc } from "@pbgo/content-kit"

export const TEXTS_ID = "texts"

/** A text in the languages that have a source: Spanish and German are left out, gaps for the Studio, and never a translation the seed cannot source (the board shows the English meanwhile). */
type Said = { fr: string; en: string }

/**
 * The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (`core/server/settings.ts`: every character outside letters, digits, `_` and `-` becomes `_`). A seed that wrote another one would add each text a second time to a
 * list the Copy page had already saved, since the merge pairs the items by `_key`.
 */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/**
 * The words the engine names by key instead of carrying them (docs/engine/01-the-game/07-parameters.md, "The words of options and scores"): the game has no option, so only the lines of the score of a player, listed in `scoreLines` of `GAME`: the
 * hands played and the hands the player finished first, by playing their last card (`score.<line>`). `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine. English follows the English rulebook's words (a hand,
 * "be the first to discard all the cards from your hand"), French the French rulebook's (une manche, « soyez le premier ou la première à vous défausser de toutes les cartes de votre main »): both are written for the platform, for the owner to read.
 * Spanish and German have no source and stay empty.
 */
export const ENGINE_TEXTS: (Said & { key: string })[] = [
  { key: "option.odin-thors-hammer.label", fr: "Le Marteau de Thor", en: "Thor’s Hammer" },
  {
    key: "option.odin-thors-hammer.help",
    fr: "Une carte en plus, jouée seule, qui bat n’importe quelle combinaison et reste au centre comme un 10 : seule une combinaison d’exactement 2 cartes la bat. Elle vaut 5 points si elle reste en main.",
    en: "One more card, played alone, that beats any set and stays in the middle as a 10: only a set of exactly 2 cards beats it. It is worth 5 points if it stays in your hand.",
  },
  { key: "option.odin-grumpy-goat.label", fr: "La chèvre ronchon", en: "Grumpy Goat" },
  {
    key: "option.odin-grumpy-goat.help",
    fr: "Une carte en plus, joker de n’importe quelle couleur avec une valeur de 0, toujours placée en dernière position. Elle vaut 5 points si elle reste en main.",
    en: "One more card, a joker of any colour worth 0, always in last position in a set. It is worth 5 points if it stays in your hand.",
  },
  { key: "score.hands", fr: "Manches jouées", en: "Hands played" },
  { key: "score.ended", fr: "Manches terminées en premier", en: "Hands finished first" },
]

/**
 * The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the refusals only Odin can explain, the others being worded by the platform. `parity/engine.test.ts` keeps this list equal to `ERROR_CODES`. A player only meets them
 * through a screen that is out of date, since the board offers no play the engine would refuse (`playRefusal` of the engine, before it sends). English follows the English rulebook's words (the middle of the table, a set of the same number or the same
 * colour, the value), French the French rulebook's (le centre de la table, un tour, la même valeur ou la même couleur) with the platform's "vous": both are written for the platform, for the owner to read. Spanish and German have no source and stay empty.
 */
export const ERROR_MESSAGES: (Said & { code: string })[] = [
  {
    code: "LEAD_ONE_CARD",
    fr: "Commencez le tour avec une seule carte, ou avec toute votre main si elle est d’une seule valeur ou d’une seule couleur.",
    en: "Start the round with one card, or with your whole hand if it is all of one number or of one colour.",
  },
  { code: "CANNOT_PASS", fr: "Vous commencez ce tour : posez une carte, vous ne pouvez pas passer.", en: "You start this round: play a card, you cannot pass." },
  { code: "WRONG_COUNT", fr: "Jouez autant de cartes qu’il y en a au centre de la table, ou une de plus.", en: "Play as many cards as there are in the middle of the table, or one more." },
  { code: "NOT_A_SET", fr: "Plusieurs cartes doivent être de la même valeur ou de la même couleur.", en: "Several cards must all be of the same number or of the same colour." },
  { code: "TOO_LOW", fr: "La valeur de vos cartes doit être supérieure à celle du centre de la table.", en: "The value of your cards must be higher than the value in the middle of the table." },
]

/**
 * The words of the board: the fields of the "Board" tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts`, which `board-words.test.ts` keeps equal to this list and to the Studio). The `{placeholders}` are filled in by the board: `{number}` is the hand or the number of a card,
 * `{count}` the points that end the game, `{points}` the points of a hand, `{colors}` and `{color}` the names of colours, `{card}` and `{cards}` the names of cards, `{value}` and `{over}` the value of a set and of the set it beats, `{player}` and `{winners}` the names of players and `{scores}` the points of the others at the end of a hand. The board speaks to a player as "tu", like the prompts of the other games. English is the base every language falls back to and follows the English rulebook's words (a hand, the middle of the table); French follows the French rulebook's
 * (une manche, le centre de la table). Both are written for the platform, for the owner to read; Spanish and German have no source and stay empty.
 */
export const BOARD_WORDS: (Said & { key: string })[] = [
  { key: "start", fr: "Videz votre main en premier !", en: "Empty your hand first!" },
  { key: "dealNumber", fr: "Manche {number}", en: "Hand {number}" },
  { key: "target", fr: "La partie s’arrête à {count} points", en: "The game ends at {count} points" },
  { key: "colorsOut", fr: "Hors jeu : {colors}", en: "Out of the game: {colors}" },
  { key: "passed", fr: "A passé", en: "Passed" },
  { key: "dealPoints", fr: "+{points} cette manche", en: "+{points} this hand" },
  { key: "dealEnded", fr: "Main vidée", en: "Hand emptied" },
  { key: "pickLead", fr: "Choisis une carte pour commencer le tour", en: "Choose a card to start the round" },
  { key: "pickLeadWhole", fr: "Choisis une carte, ou toute ta main", en: "Choose a card, or your whole hand" },
  { key: "leadWhole", fr: "Une seule carte, ou toute ta main", en: "One card, or your whole hand" },
  { key: "playLead", fr: "Touche le centre de la table pour poser", en: "Press the middle of the table to play" },
  { key: "pickFollow", fr: "Choisis des cartes à poser au centre, ou passe", en: "Choose cards to play on the middle, or pass" },
  { key: "cannotPlay", fr: "Rien ne bat le centre : passe", en: "Nothing beats the middle: pass" },
  { key: "wrongCount", fr: "Autant de cartes qu’au centre, ou une de plus", en: "As many cards as the middle, or one more" },
  { key: "tooLow", fr: "Pas assez pour battre le centre", en: "Not enough to beat the middle" },
  { key: "takeOne", fr: "Touche la carte du centre pour poser et la récupérer", en: "Press the card in the middle to play and take it back" },
  { key: "takeChoose", fr: "Touche la carte du centre à récupérer", en: "Press the card of the middle to take back" },
  { key: "playLast", fr: "Touche le centre pour poser tes dernières cartes", en: "Press the middle to play your last cards" },
  { key: "pass", fr: "Passer", en: "Pass" },
  { key: "cardName", fr: "{number} {color}", en: "{color} {number}" },
  { key: "pickCard", fr: "Choisir {card}", en: "Pick {card}" },
  { key: "takeBack", fr: "Récupérer {card}", en: "Take back {card}" },
  { key: "playHere", fr: "Poser au centre", en: "Play on the middle" },
  { key: "eventOut", fr: "Deux couleurs hors jeu : {colors}", en: "Two colours out: {colors}" },
  { key: "eventDeal", fr: "Distribue la manche {number}", en: "Deals hand {number}" },
  { key: "eventLead", fr: "Commence le tour avec {cards} ({value})", en: "Leads {cards} ({value})" },
  { key: "eventPlay", fr: "Pose {cards} ({value}) sur {over}, récupère {card}", en: "Plays {cards} ({value}) on {over}, takes back {card}" },
  { key: "eventPlayLast", fr: "Pose {cards} ({value}) sur {over} et vide sa main", en: "Plays {cards} ({value}) on {over} and empties their hand" },
  { key: "eventPass", fr: "Passe", en: "Passes" },
  { key: "eventCleared", fr: "Tout le monde passe : {player} commence le tour suivant", en: "All passed: {player} starts the next round" },
  { key: "eventEnd", fr: "Termine la manche : {scores}", en: "Ends the hand: {scores}" },
  { key: "eventOver", fr: "Partie gagnée par {winners}", en: "Game won by {winners}" },
]

/**
 * The sentence that crowns the winner of a table, read when a game ends: the shared `victoryPhrases` of `texts` (a `localeStringList`), one in English and one in French, which is all the game needs: more can be added in the Studio. `{pseudo}` is the
 * winner and `{points}` their total, the way the Copy page names them. The announcement of the end of the game shows what comes before `{pseudo}` and puts the winner and their points in its subtitle, so the sentence leads to the name. It says what the
 * rules say, the fewest points win (rulebook, p. 1). Written for the platform, for the owner to read; Spanish and German stay empty (the English is shown).
 */
export const VICTORY_PHRASES: Record<keyof Said, string[]> = {
  fr: ["Le moins de points l’emporte, et cette fois c’est {pseudo} ({points} pts)"],
  en: ["The fewest points win, and this time it’s {pseudo} ({points} pts)"],
}

/** A `localeString` and a `localeText` of the shared Studio schema with the languages that have a text. The content kit's builders refuse an empty language; here Spanish and German stay empty on purpose, as in the colours. */
const localeStringOf = ({ fr, en }: Said) => ({ _type: "localeString" as const, fr, en })
const localeTextOf = ({ fr, en }: Said) => ({ _type: "localeText" as const, fr, en })

/**
 * The part of the shared `texts` document that the seed fills: the messages of the game's own error codes and the engine's words, one keyed item each (the `_key` the Copy page writes), the words of the board, one `localeString` each under the name of
 * its field, and the victory phrase, so that the seed adds the ones Sanity lacks and keeps the ones edited in the Studio. Everything else of Copy (the interface labels, the messages of the shared codes, which the platform words) is set in the Studio and
 * left alone.
 */
export function buildTexts(): SeedDoc {
  return {
    _id: TEXTS_ID,
    _type: "texts",
    victoryPhrases: { _type: "localeStringList", fr: [...VICTORY_PHRASES.fr], en: [...VICTORY_PHRASES.en] },
    errorMessages: ERROR_MESSAGES.map(({ code, ...words }) => ({ _key: code, _type: "errorMessage", code, message: localeStringOf(words) })),
    engineTexts: ENGINE_TEXTS.map(({ key, ...words }) => ({ _key: engineTextKey(key), _type: "engineText", key, text: localeTextOf(words) })),
    ...Object.fromEntries(BOARD_WORDS.map(({ key, ...words }) => [key, localeStringOf(words)])),
  }
}
