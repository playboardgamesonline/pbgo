import { localeString, localeText, type SeedDoc } from "@pbgo/content-kit"

export const TEXTS_ID = "texts"

/** A word of the game in the four languages: the traditional words of each language for the game (trump is "atout", "triunfo", "Trumpf"; a round "donne", "mano", "Runde"; taking every trick "capot" in French and in German). */
export type Word = { en: string; fr: string; es: string; de: string }

/** The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (every character outside letters, digits, `_` and `-` becomes `_`). */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/** The words the engine names by key instead of carrying them: its three options and the score line of the end screen. `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine. */
export const ENGINE_TEXTS: (Word & { key: string })[] = [
  { key: "option.target.label", en: "Points to end the game", fr: "Points de fin de partie", es: "Puntos para terminar", de: "Punkte bis Spielende" },
  { key: "option.target.help", en: "The game ends after the round that takes a team to this total; the higher total wins.", fr: "La partie s’arrête après la donne où une équipe atteint ce total ; le plus grand total gagne.", es: "La partida termina tras la mano en que un equipo llega a este total; gana el total más alto.", de: "Das Spiel endet nach der Runde, in der ein Team diese Summe erreicht; die höhere Summe gewinnt." },
  { key: "option.turnSeconds.label", en: "Seconds per turn", fr: "Secondes par tour", es: "Segundos por turno", de: "Sekunden pro Zug" },
  { key: "option.turnSeconds.help", en: "0: no clock. Otherwise the player passes or plays a card when the time is up.", fr: "0 : pas de chrono. Sinon le joueur passe ou joue une carte à la fin du temps.", es: "0: sin reloj. Si no, el jugador pasa o juega una carta al acabarse el tiempo.", de: "0: keine Uhr. Sonst passt der Spieler oder spielt eine Karte, wenn die Zeit um ist." },
  { key: "score.round", en: "Round {number}", fr: "Donne {number}", es: "Mano {number}", de: "Runde {number}" },
]

/** The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the rules only Belote can explain. A player meets one through a screen that is out of date only. */
export const ERROR_MESSAGES: (Word & { code: string })[] = [
  { code: "INVALID_BID", en: "Take the suit of the card turned up, or name another suit in the second turn.", fr: "Prends la couleur de la carte retournée, ou nomme une autre couleur au second tour.", es: "Toma el palo de la carta vuelta, o nombra otro palo en la segunda vuelta.", de: "Nimm die Farbe der aufgedeckten Karte, oder nenne in der zweiten Runde eine andere Farbe." },
  { code: "MUST_FOLLOW_SUIT", en: "You hold the lead suit: play a card of that suit.", fr: "Tu as la couleur demandée : joue une carte de cette couleur.", es: "Tienes el palo de salida: juega una carta de ese palo.", de: "Du hast die angespielte Farbe: Spiele eine Karte dieser Farbe." },
  { code: "MUST_OVERTRUMP", en: "You hold a higher trump: play it.", fr: "Tu as un atout plus fort : joue-le.", es: "Tienes un triunfo más alto: juégalo.", de: "Du hast einen höheren Trumpf: Spiele ihn." },
  { code: "MUST_TRUMP", en: "You cannot follow and your partner is not winning the trick: play a trump.", fr: "Tu ne peux pas fournir et ton partenaire n’est pas maître : coupe avec un atout.", es: "No puedes seguir el palo y tu compañero no gana la baza: juega un triunfo.", de: "Du kannst nicht bedienen und dein Partner liegt nicht vorn: Spiele einen Trumpf." },
]

/**
 * The words of the board: the fields of the Board tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts` and `BOARD_WORD_TITLES` of the Studio, which `board-words.test.ts` keeps equal to this list). The
 * `{placeholders}` are filled in by the board: `{count}` a number of points or of cards, `{number}` a round, `{player}` a player's name, `{suit}` the name of a suit, `{rank}` the name or the figure of a rank, `{card}` the
 * spoken name of a card, `{points}` a number of points. The board speaks to a player as "tu", like the other games.
 */
export const BOARD_WORDS: (Word & { key: string })[] = [
  { key: "start", en: "Belote!", fr: "Belote !", es: "¡Belote!", de: "Belote!" },
  { key: "toPoints", en: "Game to {count} points", fr: "Partie en {count} points", es: "Partida a {count} puntos", de: "Spiel bis {count} Punkte" },
  { key: "roundNumber", en: "Round {number}", fr: "Donne {number}", es: "Mano {number}", de: "Runde {number}" },
  { key: "dealer", en: "{player} deals", fr: "{player} distribue", es: "{player} reparte", de: "{player} gibt" },
  { key: "bidFirst", en: "Take {suit} as trump?", fr: "Prendre à {suit} ?", es: "¿Tomar {suit} como triunfo?", de: "{suit} als Trumpf nehmen?" },
  { key: "bidSecond", en: "Name a trump or pass", fr: "Nomme un atout ou passe", es: "Nombra un triunfo o pasa", de: "Nenne einen Trumpf oder passe" },
  { key: "take", en: "Take", fr: "Prendre", es: "Tomar", de: "Nehmen" },
  { key: "takeSuit", en: "Take {suit}", fr: "Prendre à {suit}", es: "Tomar {suit}", de: "{suit} nehmen" },
  { key: "pass", en: "Pass", fr: "Passer", es: "Pasar", de: "Passen" },
  { key: "passed", en: "Pass", fr: "Passe", es: "Paso", de: "Passe" },
  { key: "taker", en: "Taker · {suit}", fr: "Preneur · {suit}", es: "Toma · {suit}", de: "Spieler · {suit}" },
  { key: "trump", en: "Trump: {suit}", fr: "Atout : {suit}", es: "Triunfo: {suit}", de: "Trumpf: {suit}" },
  { key: "contract", en: "{player} takes {suit}", fr: "{player} prend à {suit}", es: "{player} toma {suit}", de: "{player} nimmt {suit}" },
  { key: "redeal", en: "Nobody takes: new deal", fr: "Personne ne prend : on redistribue", es: "Nadie toma: se reparte de nuevo", de: "Keiner nimmt: neu geben" },
  { key: "playCard", en: "Play a card", fr: "Joue une carte", es: "Juega una carta", de: "Spiele eine Karte" },
  { key: "followSuit", en: "Play a card of {suit}", fr: "Fournis à {suit}", es: "Sigue el palo de {suit}", de: "Bediene {suit}" },
  { key: "playHere", en: "Play the card here", fr: "Jouer la carte ici", es: "Jugar la carta aquí", de: "Karte hier spielen" },
  { key: "playNamed", en: "Pick: {card}", fr: "Choisir : {card}", es: "Elegir: {card}", de: "Wählen: {card}" },
  { key: "cardName", en: "{rank} of {suit}", fr: "{rank} de {suit}", es: "{rank} de {suit}", de: "{suit} {rank}" },
  { key: "jack", en: "Jack", fr: "Valet", es: "Jota", de: "Bube" },
  { key: "queen", en: "Queen", fr: "Dame", es: "Reina", de: "Dame" },
  { key: "king", en: "King", fr: "Roi", es: "Rey", de: "König" },
  { key: "ace", en: "Ace", fr: "As", es: "As", de: "Ass" },
  { key: "clubs", en: "clubs", fr: "trèfle", es: "tréboles", de: "Kreuz" },
  { key: "diamonds", en: "diamonds", fr: "carreau", es: "diamantes", de: "Karo" },
  { key: "spades", en: "spades", fr: "pique", es: "picas", de: "Pik" },
  { key: "hearts", en: "hearts", fr: "cœur", es: "corazones", de: "Herz" },
  { key: "belote", en: "Belote!", fr: "Belote !", es: "¡Belote!", de: "Belote!" },
  { key: "rebelote", en: "Rebelote!", fr: "Rebelote !", es: "¡Rebelote!", de: "Rebelote!" },
  { key: "roundPoints", en: "{a} – {b}", fr: "{a} – {b}", es: "{a} – {b}", de: "{a} – {b}" },
  { key: "made", en: "Contract made", fr: "Contrat rempli", es: "Contrato cumplido", de: "Spiel gewonnen" },
  { key: "failed", en: "Contract lost", fr: "Dedans !", es: "Contrato perdido", de: "Spiel verloren" },
  { key: "capot", en: "Capot: every trick!", fr: "Capot !", es: "¡Capote: todas las bazas!", de: "Capot: alle Stiche!" },
  { key: "eventRound", en: "Round {number} is dealt", fr: "Donne {number} distribuée", es: "Se reparte la mano {number}", de: "Runde {number} wird gegeben" },
  { key: "eventTake", en: "Takes {suit}", fr: "Prend à {suit}", es: "Toma {suit}", de: "Nimmt {suit}" },
  { key: "eventPass", en: "Passes", fr: "Passe", es: "Pasa", de: "Passt" },
  { key: "eventRedeal", en: "Nobody takes: new deal", fr: "Personne ne prend : on redistribue", es: "Nadie toma: se reparte de nuevo", de: "Keiner nimmt: neu geben" },
  { key: "eventPlay", en: "Plays {card}", fr: "Joue {card}", es: "Juega {card}", de: "Spielt {card}" },
  { key: "eventBelote", en: "Says {word}", fr: "Annonce {word}", es: "Anuncia {word}", de: "Sagt {word}" },
  { key: "eventTrick", en: "Wins the trick (+{points})", fr: "Remporte le pli (+{points})", es: "Gana la baza (+{points})", de: "Gewinnt den Stich (+{points})" },
  { key: "eventScored", en: "Round scored: {a} – {b}", fr: "Donne comptée : {a} – {b}", es: "Mano contada: {a} – {b}", de: "Runde gewertet: {a} – {b}" },
  { key: "momentCut", en: "{player} trumps your card", fr: "{player} coupe ta carte", es: "{player} fallea tu carta", de: "{player} sticht deine Karte" },
  { key: "momentOver", en: "{player} takes the trick from you", fr: "{player} prend ta levée", es: "{player} te quita la baza", de: "{player} nimmt dir den Stich ab" },
]

/** The phrase of the end of the game: the higher team total wins. `{pseudo}` is the winner and `{points}` their total, the way the Copy page names them. */
export const VICTORY_PHRASES: Record<keyof Word, string[]> = {
  en: ["The team of {pseudo} wins with {points} pts"],
  fr: ["L’équipe de {pseudo} l’emporte avec {points} pts"],
  es: ["El equipo de {pseudo} gana con {points} pts"],
  de: ["Das Team von {pseudo} gewinnt mit {points} Pkt."],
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
