import { localeString, localeText, type SeedDoc } from "@pbgo/content-kit"

export const TEXTS_ID = "texts"

/** A word of the game in the four languages: the traditional words of each language for the game (trump is "atout", "triunfo", "Trumpf"; a round "donne", "mano", "Runde"; the bouts "Oudler" in German). */
export type Word = { en: string; fr: string; es: string; de: string }

/** The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (every character outside letters, digits, `_` and `-` becomes `_`). */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/** The words the engine names by key instead of carrying them: its three options and the score line of the end screen. `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine. */
export const ENGINE_TEXTS: (Word & { key: string })[] = [
  { key: "option.rounds.label", en: "Rounds", fr: "Donnes", es: "Manos", de: "Runden" },
  { key: "option.rounds.help", en: "How many rounds are scored before the game ends; a round that nobody takes is dealt again and does not count.", fr: "Le nombre de donnes comptées avant la fin de la partie ; une donne où personne ne prend est redistribuée et ne compte pas.", es: "Cuántas manos se cuentan antes del final; una mano en la que nadie toma se reparte de nuevo y no cuenta.", de: "Wie viele Runden gezählt werden, bevor das Spiel endet; eine Runde, in der niemand spielt, wird neu gegeben und zählt nicht." },
  { key: "option.turnSeconds.label", en: "Seconds per turn", fr: "Secondes par tour", es: "Segundos por turno", de: "Sekunden pro Zug" },
  { key: "option.turnSeconds.help", en: "0: no clock. Otherwise the player passes or plays a card when the time is up.", fr: "0 : pas de chrono. Sinon le joueur passe ou joue une carte à la fin du temps.", es: "0: sin reloj. Si no, el jugador pasa o juega una carta al acabarse el tiempo.", de: "0: keine Uhr. Sonst passt der Spieler oder spielt eine Karte, wenn die Zeit um ist." },
  { key: "option.handful.label", en: "Poignée", fr: "Poignée", es: "Poignée", de: "Poignée" },
  { key: "option.handful.help", en: "Before your first card, show 10, 13 or 15 trumps (at 4 players) for 20, 30 or 40 points to the side that wins the round.", fr: "Avant ta première carte, montre 10, 13 ou 15 atouts (à 4 joueurs) : 20, 30 ou 40 points pour le camp qui gagne la donne.", es: "Antes de tu primera carta, muestra 10, 13 o 15 triunfos (a 4 jugadores): 20, 30 o 40 puntos para el bando que gana la mano.", de: "Zeige vor deiner ersten Karte 10, 13 oder 15 Trümpfe (zu viert): 20, 30 oder 40 Punkte für die Seite, die die Runde gewinnt." },
  { key: "option.slam.label", en: "Chelem", fr: "Chelem", es: "Chelem", de: "Schlemm" },
  { key: "option.slam.help", en: "The taker may announce taking every trick: 400 points when made, 200 lost when missed; 200 when made without announcing it.", fr: "Le preneur peut annoncer qu’il fera tous les plis : 400 points s’il réussit, 200 perdus s’il échoue ; 200 s’il le fait sans l’annoncer.", es: "El que toma puede anunciar que hará todas las bazas: 400 puntos si lo logra, 200 perdidos si falla; 200 si lo logra sin anunciarlo.", de: "Der Spieler kann ansagen, alle Stiche zu machen: 400 Punkte bei Erfolg, 200 verloren bei Misserfolg; 200, wenn er es ohne Ansage schafft." },
  { key: "score.round", en: "Round {number}", fr: "Donne {number}", es: "Mano {number}", de: "Runde {number}" },
]

/** The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the rules only Tarot can explain. A player meets one through a screen that is out of date only. */
export const ERROR_MESSAGES: (Word & { code: string })[] = [
  { code: "INVALID_BID", en: "Pass, or bid a contract higher than the one said before.", fr: "Passe, ou annonce un contrat plus fort que le précédent.", es: "Pasa, o apuesta un contrato más alto que el anterior.", de: "Passe, oder biete ein höheres Spiel als das vorige." },
  { code: "INVALID_CALL", en: "Call a king you do not hold (a queen when you hold the four kings).", fr: "Appelle un roi que tu n’as pas (une dame si tu as les quatre rois).", es: "Llama a un rey que no tengas (una reina si tienes los cuatro reyes).", de: "Rufe einen König, den du nicht hast (eine Dame, wenn du alle vier Könige hast)." },
  { code: "INVALID_DISCARD", en: "Put aside as many cards as the chien held, with no king and no bout, and a trump only when nothing else is left.", fr: "Écarte autant de cartes que le chien en avait, sans roi ni bout, et un atout seulement s’il ne reste rien d’autre.", es: "Aparta tantas cartas como tenía el perro, sin reyes ni bouts, y un triunfo solo si no queda otra cosa.", de: "Lege so viele Karten ab, wie der Hund hatte, ohne König und ohne Oudler, und einen Trumpf nur, wenn nichts anderes bleibt." },
  { code: "INVALID_HANDFUL", en: "Show exactly the trumps of a poignée; the excuse only when you show all your trumps.", fr: "Montre exactement les atouts d’une poignée ; l’excuse seulement si tu montres tous tes atouts.", es: "Muestra exactamente los triunfos de una poignée; la excusa solo si muestras todos tus triunfos.", de: "Zeige genau die Trümpfe einer Poignée; die Excuse nur, wenn du alle deine Trümpfe zeigst." },
  { code: "MUST_FOLLOW_SUIT", en: "You hold the lead suit: play a card of that suit.", fr: "Tu as la couleur demandée : joue une carte de cette couleur.", es: "Tienes el palo de salida: juega una carta de ese palo.", de: "Du hast die angespielte Farbe: Spiele eine Karte dieser Farbe." },
  { code: "MUST_OVERTRUMP", en: "You hold a higher trump: play it.", fr: "Tu as un atout plus fort : joue-le.", es: "Tienes un triunfo más alto: juégalo.", de: "Du hast einen höheren Trumpf: Spiele ihn." },
  { code: "MUST_TRUMP", en: "You cannot follow: play a trump.", fr: "Tu ne peux pas fournir : coupe avec un atout.", es: "No puedes seguir el palo: juega un triunfo.", de: "Du kannst nicht bedienen: Spiele einen Trumpf." },
]

/**
 * The words of the board: the fields of the Board tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts` and `BOARD_WORD_TITLES` of the Studio, which `board-words.test.ts` keeps equal to this list). The
 * `{placeholders}` are filled in by the board: `{count}` a number of points or of cards, `{number}` a round, `{player}` a player's name, `{suit}` the name of a suit, `{rank}` the name or the figure of a rank, `{card}` the
 * spoken name of a card, `{points}` a number of points. The board speaks to a player as "tu", like the other games.
 */
export const BOARD_WORDS: (Word & { key: string })[] = [
  { key: "start", en: "Tarot!", fr: "Tarot !", es: "¡Tarot!", de: "Tarock!" },
  { key: "toRounds", en: "Game of {count} rounds", fr: "Partie en {count} donnes", es: "Partida a {count} manos", de: "Spiel über {count} Runden" },
  { key: "roundNumber", en: "Round {number}", fr: "Donne {number}", es: "Mano {number}", de: "Runde {number}" },
  { key: "dealer", en: "{player} deals", fr: "{player} distribue", es: "{player} reparte", de: "{player} gibt" },
  { key: "bidTitle", en: "Your bid", fr: "Ton enchère", es: "Tu apuesta", de: "Dein Gebot" },
  { key: "petite", en: "Petite", fr: "Petite", es: "Pequeña", de: "Kleine" },
  { key: "garde", en: "Garde", fr: "Garde", es: "Guardia", de: "Garde" },
  { key: "gardeSans", en: "Garde sans", fr: "Garde sans", es: "Guardia sin", de: "Garde ohne" },
  { key: "gardeContre", en: "Garde contre", fr: "Garde contre", es: "Guardia contra", de: "Garde gegen" },
  { key: "pass", en: "Pass", fr: "Passe", es: "Paso", de: "Passe" },
  { key: "passed", en: "Passed", fr: "Passe", es: "Pasa", de: "Passt" },
  { key: "callTitle", en: "Call a king", fr: "Appelle un roi", es: "Llama a un rey", de: "Rufe einen König" },
  { key: "called", en: "Called: {card}", fr: "Appel : {card}", es: "Llamada: {card}", de: "Gerufen: {card}" },
  { key: "taker", en: "{contract}", fr: "{contract}", es: "{contract}", de: "{contract}" },
  { key: "partner", en: "Partner", fr: "Partenaire", es: "Compañero", de: "Partner" },
  { key: "contract", en: "{player}: {contract}", fr: "{player} : {contract}", es: "{player}: {contract}", de: "{player}: {contract}" },
  { key: "partnerKnown", en: "{player} is the partner", fr: "{player} est le partenaire", es: "{player} es el compañero", de: "{player} ist der Partner" },
  { key: "redeal", en: "New deal", fr: "Nouvelle donne", es: "Nueva mano", de: "Neues Geben" },
  { key: "discard", en: "Put {count} cards aside", fr: "Écarte {count} cartes", es: "Aparta {count} cartas", de: "Lege {count} Karten ab" },
  { key: "discardHere", en: "Put these cards aside", fr: "Mettre ces cartes à l’écart", es: "Apartar estas cartas", de: "Diese Karten ablegen" },
  { key: "pickNamed", en: "Pick {card}", fr: "Choisir {card}", es: "Elegir {card}", de: "{card} wählen" },
  { key: "playCard", en: "Play a card", fr: "Joue une carte", es: "Juega una carta", de: "Spiele eine Karte" },
  { key: "followSuit", en: "Play {suit}", fr: "Joue {suit}", es: "Juega {suit}", de: "Spiele {suit}" },
  { key: "playHere", en: "Play the card here", fr: "Jouer la carte ici", es: "Jugar la carta aquí", de: "Karte hier spielen" },
  { key: "playNamed", en: "Pick {card}", fr: "Choisir {card}", es: "Elegir {card}", de: "{card} wählen" },
  { key: "cardName", en: "{rank} of {suit}", fr: "{rank} de {suit}", es: "{rank} de {suit}", de: "{suit} {rank}" },
  { key: "trumpName", en: "Trump {number}", fr: "Atout {number}", es: "Triunfo {number}", de: "Trumpf {number}" },
  { key: "excuse", en: "Excuse", fr: "Excuse", es: "Excusa", de: "Sküs" },
  { key: "ace", en: "Ace", fr: "As", es: "As", de: "Ass" },
  { key: "jack", en: "Jack", fr: "Valet", es: "Sota", de: "Bube" },
  { key: "knight", en: "Knight", fr: "Cavalier", es: "Caballo", de: "Reiter" },
  { key: "queen", en: "Queen", fr: "Dame", es: "Reina", de: "Dame" },
  { key: "king", en: "King", fr: "Roi", es: "Rey", de: "König" },
  { key: "clubs", en: "clubs", fr: "trèfle", es: "tréboles", de: "Kreuz" },
  { key: "diamonds", en: "diamonds", fr: "carreau", es: "diamantes", de: "Karo" },
  { key: "spades", en: "spades", fr: "pique", es: "picas", de: "Pik" },
  { key: "hearts", en: "hearts", fr: "cœur", es: "corazones", de: "Herz" },
  { key: "trumps", en: "trumps", fr: "atout", es: "triunfo", de: "Trumpf" },
  { key: "made", en: "Contract made", fr: "Contrat rempli", es: "Contrato cumplido", de: "Spiel gewonnen" },
  { key: "failed", en: "Contract lost", fr: "Contrat chuté", es: "Contrato fallado", de: "Spiel verloren" },
  { key: "roundPoints", en: "{points} points for {needed}", fr: "{points} points pour {needed}", es: "{points} puntos de {needed}", de: "{points} Punkte von {needed}" },
  { key: "petitAuBout", en: "Petit au bout", fr: "Petit au bout", es: "Pequeño al final", de: "Pagat ultimo" },
  { key: "eventRound", en: "Round {number} is dealt", fr: "Donne {number}", es: "Se reparte la mano {number}", de: "Runde {number} wird gegeben" },
  { key: "eventBid", en: "bids {contract}", fr: "annonce {contract}", es: "apuesta {contract}", de: "bietet {contract}" },
  { key: "eventPass", en: "passes", fr: "passe", es: "pasa", de: "passt" },
  { key: "eventRedeal", en: "Nobody took: new deal", fr: "Personne ne prend : nouvelle donne", es: "Nadie toma: nueva mano", de: "Niemand spielt: neues Geben" },
  { key: "eventCall", en: "calls the {card}", fr: "appelle le {card}", es: "llama al {card}", de: "ruft {card}" },
  { key: "eventDiscard", en: "puts {count} cards aside", fr: "écarte {count} cartes", es: "aparta {count} cartas", de: "legt {count} Karten ab" },
  { key: "eventPlay", en: "plays the {card}", fr: "joue le {card}", es: "juega el {card}", de: "spielt {card}" },
  { key: "eventPartner", en: "is the partner", fr: "est le partenaire", es: "es el compañero", de: "ist der Partner" },
  { key: "eventTrick", en: "wins the trick", fr: "remporte le pli", es: "gana la baza", de: "gewinnt den Stich" },
  { key: "eventScored", en: "Round scored: {points} points for {needed}", fr: "Donne comptée : {points} points pour {needed}", es: "Mano contada: {points} puntos de {needed}", de: "Runde gezählt: {points} Punkte von {needed}" },
  { key: "momentCut", en: "{player} trumps your card", fr: "{player} coupe ta carte", es: "{player} fallea tu carta", de: "{player} sticht deine Karte" },
  { key: "momentOver", en: "{player} takes the trick from you", fr: "{player} prend ta levée", es: "{player} te quita la baza", de: "{player} nimmt dir den Stich ab" },
  { key: "momentCalled", en: "{player} calls your king", fr: "{player} appelle ton roi", es: "{player} llama a tu rey", de: "{player} ruft deinen König" },
  { key: "slamTitle", en: "Announce a chelem?", fr: "Annoncer un chelem ?", es: "¿Anunciar un chelem?", de: "Schlemm ansagen?" },
  { key: "slamYes", en: "Announce the chelem", fr: "Annoncer le chelem", es: "Anunciar el chelem", de: "Schlemm ansagen" },
  { key: "slamNo", en: "No chelem", fr: "Pas de chelem", es: "Sin chelem", de: "Kein Schlemm" },
  { key: "slam", en: "Chelem", fr: "Chelem", es: "Chelem", de: "Schlemm" },
  { key: "slamAnnounced", en: "{player} announces a chelem", fr: "{player} annonce un chelem", es: "{player} anuncia un chelem", de: "{player} sagt einen Schlemm an" },
  { key: "eventSlam", en: "Announces a chelem", fr: "Annonce un chelem", es: "Anuncia un chelem", de: "Sagt einen Schlemm an" },
  { key: "handfulTitle", en: "Show a poignée?", fr: "Montrer une poignée ?", es: "¿Mostrar una poignée?", de: "Eine Poignée zeigen?" },
  { key: "handfulSimple", en: "Simple poignée ({count} trumps)", fr: "Poignée simple ({count} atouts)", es: "Poignée simple ({count} triunfos)", de: "Einfache Poignée ({count} Trümpfe)" },
  { key: "handfulDouble", en: "Double poignée ({count} trumps)", fr: "Double poignée ({count} atouts)", es: "Poignée doble ({count} triunfos)", de: "Doppelte Poignée ({count} Trümpfe)" },
  { key: "handfulTriple", en: "Triple poignée ({count} trumps)", fr: "Triple poignée ({count} atouts)", es: "Poignée triple ({count} triunfos)", de: "Dreifache Poignée ({count} Trümpfe)" },
  { key: "handfulNone", en: "Show nothing", fr: "Ne rien montrer", es: "No mostrar nada", de: "Nichts zeigen" },
  { key: "handful", en: "Poignée", fr: "Poignée", es: "Poignée", de: "Poignée" },
  { key: "handfulShown", en: "{player} shows {count} trumps", fr: "{player} montre {count} atouts", es: "{player} muestra {count} triunfos", de: "{player} zeigt {count} Trümpfe" },
  { key: "eventHandful", en: "Shows {count} trumps", fr: "Montre {count} atouts", es: "Muestra {count} triunfos", de: "Zeigt {count} Trümpfe" },
]

/** The phrase of the end of the game: the highest total wins. `{pseudo}` is the winner and `{points}` their total, the way the Copy page names them. */
export const VICTORY_PHRASES: Record<keyof Word, string[]> = {
  en: ["{pseudo} wins with {points} pts"],
  fr: ["{pseudo} l’emporte avec {points} pts"],
  es: ["{pseudo} gana con {points} pts"],
  de: ["{pseudo} gewinnt mit {points} Pkt."],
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
