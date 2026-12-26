import { localeString, localeText, type SeedDoc } from "@pbgo/content-kit"

export const TEXTS_ID = "texts"

/** A word of the game in the four languages: the traditional words of each language for the game (a round is "manche", "mano", "Runde"; a meld "combinaison", "combinación", "Kombination"). */
export type Word = { en: string; fr: string; es: string; de: string }

/** The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (every character outside letters, digits, `_` and `-` becomes `_`). */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/** The words the engine names by key instead of carrying them: its three options and the score line of the end screen. `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine. */
export const ENGINE_TEXTS: (Word & { key: string })[] = [
  { key: "option.target.label", en: "Points to end the game", fr: "Points de fin de partie", es: "Puntos para terminar", de: "Punkte bis Spielende" },
  { key: "option.target.help", en: "The game ends after the round that takes a player to this total of penalties; the lowest total wins.", fr: "La partie s’arrête après la manche où un joueur atteint ce total de pénalités ; le plus petit total gagne.", es: "La partida termina tras la mano en que un jugador llega a este total de penalizaciones; gana el total más bajo.", de: "Das Spiel endet nach der Runde, in der ein Spieler diese Strafpunkte erreicht; die niedrigste Summe gewinnt." },
  { key: "option.turnSeconds.label", en: "Seconds per turn", fr: "Secondes par tour", es: "Segundos por turno", de: "Sekunden pro Zug" },
  { key: "option.turnSeconds.help", en: "0: no clock. Otherwise the player draws and discards when the time is up.", fr: "0 : pas de chrono. Sinon le joueur pioche et défausse à la fin du temps.", es: "0: sin reloj. Si no, el jugador roba y descarta al acabarse el tiempo.", de: "0: keine Uhr. Sonst zieht der Spieler und wirft ab, wenn die Zeit um ist." },
  { key: "score.round", en: "Round {number}", fr: "Manche {number}", es: "Mano {number}", de: "Runde {number}" },
]

/** The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the rules only Rami can explain. A player meets one through a screen that is out of date only. */
export const ERROR_MESSAGES: (Word & { code: string })[] = [
  { code: "ALREADY_DREW", en: "You have drawn already: meld, lay off or discard.", fr: "Tu as déjà pioché : pose, complète ou défausse.", es: "Ya has robado: baja, añade o descarta.", de: "Du hast schon gezogen: Lege aus, lege an oder wirf ab." },
  { code: "DRAW_FIRST", en: "Draw a card first, from the stock or the discard pile.", fr: "Pioche d’abord une carte, dans la pioche ou la défausse.", es: "Roba primero una carta, del mazo o del descarte.", de: "Ziehe zuerst eine Karte, vom Stapel oder vom Ablagestapel." },
  { code: "INVALID_PILE", en: "That pile has no card to take.", fr: "Cette pile n’a pas de carte à prendre.", es: "Ese montón no tiene carta que tomar.", de: "Auf diesem Stapel liegt keine Karte." },
  { code: "INVALID_MELD", en: "These cards make no set (3 or 4 of a rank, each suit once) and no run (3 in a row of a suit).", fr: "Ces cartes ne forment ni brelan ou carré (même valeur, couleurs différentes) ni suite (3 cartes qui se suivent dans une couleur).", es: "Estas cartas no forman un grupo (3 o 4 del mismo valor, palos distintos) ni una escalera (3 seguidas del mismo palo).", de: "Diese Karten bilden weder einen Satz (3 oder 4 gleiche Werte, verschiedene Farben) noch eine Folge (3 aufeinander in einer Farbe)." },
  { code: "OPENING_TOO_LOW", en: "Your first melds must be worth 51 points together.", fr: "Tes premières combinaisons doivent valoir 51 points ensemble.", es: "Tus primeras combinaciones deben sumar 51 puntos.", de: "Deine ersten Kombinationen müssen zusammen 51 Punkte wert sein." },
  { code: "OPEN_FIRST", en: "Open first, with melds worth 51 points, before adding to the table.", fr: "Ouvre d’abord, avec 51 points de combinaisons, avant de compléter celles de la table.", es: "Abre primero, con 51 puntos de combinaciones, antes de añadir a la mesa.", de: "Lege zuerst mit 51 Punkten aus, bevor du anlegst." },
  { code: "NO_JOKER_TO_TAKE", en: "No joker of this meld stands for that card.", fr: "Aucun joker de cette combinaison ne remplace cette carte.", es: "Ningún comodín de esta combinación sustituye a esa carta.", de: "Kein Joker dieser Kombination steht für diese Karte." },
  { code: "DOES_NOT_FIT", en: "That card does not fit this meld.", fr: "Cette carte ne va pas avec cette combinaison.", es: "Esa carta no encaja en esta combinación.", de: "Diese Karte passt nicht an diese Kombination." },
  { code: "TAKEN_FROM_DISCARD", en: "You took that card from the discard pile: discard another one.", fr: "Tu viens de prendre cette carte dans la défausse : défausse une autre carte.", es: "Acabas de tomar esa carta del descarte: descarta otra.", de: "Du hast diese Karte gerade vom Ablagestapel genommen: Wirf eine andere ab." },
]

/**
 * The words of the board: the fields of the Board tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts` and `BOARD_WORD_TITLES` of the Studio, which `board-words.test.ts` keeps equal to this list). The
 * `{placeholders}` are filled in by the board: `{count}` a number of points or of cards, `{number}` a round, `{player}` a player's name, `{suit}` the name of a suit, `{rank}` the name or the figure of a rank, `{card}` the
 * spoken name of a card, `{points}` a number of points. The board speaks to a player as "tu", like the other games.
 */
export const BOARD_WORDS: (Word & { key: string })[] = [
  { key: "start", en: "Rami!", fr: "Rami !", es: "¡Rami!", de: "Rommé!" },
  { key: "toPoints", en: "Game to {count} points", fr: "Partie en {count} points", es: "Partida a {count} puntos", de: "Spiel bis {count} Punkte" },
  { key: "roundNumber", en: "Round {number}", fr: "Manche {number}", es: "Mano {number}", de: "Runde {number}" },
  { key: "dealer", en: "{player} deals", fr: "{player} distribue", es: "{player} reparte", de: "{player} gibt" },
  { key: "opened", en: "Opened", fr: "A ouvert", es: "Abrió", de: "Ausgelegt" },
  { key: "stockCount", en: "Stock: {count}", fr: "Pioche : {count}", es: "Mazo: {count}", de: "Stapel: {count}" },
  { key: "drawCard", en: "Draw a card", fr: "Pioche une carte", es: "Roba una carta", de: "Ziehe eine Karte" },
  { key: "playTurn", en: "Meld or lay off, then discard", fr: "Pose ou complète, puis défausse", es: "Baja o añade, luego descarta", de: "Lege aus oder an, dann wirf ab" },
  { key: "drawStock", en: "Draw from the stock", fr: "Piocher dans la pioche", es: "Robar del mazo", de: "Vom Stapel ziehen" },
  { key: "drawDiscard", en: "Take {card}", fr: "Prendre {card}", es: "Tomar {card}", de: "{card} nehmen" },
  { key: "meldHere", en: "Lay the cards picked", fr: "Poser les cartes choisies", es: "Bajar las cartas elegidas", de: "Gewählte Karten auslegen" },
  { key: "layOffHere", en: "Add the card to this meld", fr: "Ajouter la carte à cette combinaison", es: "Añadir la carta a esta combinación", de: "Karte an diese Kombination anlegen" },
  { key: "discardHere", en: "Discard the card", fr: "Défausser la carte", es: "Descartar la carta", de: "Karte abwerfen" },
  { key: "pickNamed", en: "Pick: {card}", fr: "Choisir : {card}", es: "Elegir: {card}", de: "Wählen: {card}" },
  { key: "cardName", en: "{rank} of {suit}", fr: "{rank} de {suit}", es: "{rank} de {suit}", de: "{suit} {rank}" },
  { key: "jack", en: "Jack", fr: "Valet", es: "Jota", de: "Bube" },
  { key: "queen", en: "Queen", fr: "Dame", es: "Reina", de: "Dame" },
  { key: "king", en: "King", fr: "Roi", es: "Rey", de: "König" },
  { key: "ace", en: "Ace", fr: "As", es: "As", de: "Ass" },
  { key: "joker", en: "Joker", fr: "Joker", es: "Comodín", de: "Joker" },
  { key: "clubs", en: "clubs", fr: "trèfle", es: "tréboles", de: "Kreuz" },
  { key: "diamonds", en: "diamonds", fr: "carreau", es: "diamantes", de: "Karo" },
  { key: "spades", en: "spades", fr: "pique", es: "picas", de: "Pik" },
  { key: "hearts", en: "hearts", fr: "cœur", es: "corazones", de: "Herz" },
  { key: "opening", en: "{player} opens with {points} points", fr: "{player} ouvre avec {points} points", es: "{player} abre con {points} puntos", de: "{player} legt mit {points} Punkten aus" },
  { key: "wentOut", en: "{player} goes out!", fr: "{player} a fini !", es: "¡{player} cierra!", de: "{player} ist fertig!" },
  { key: "roundOver", en: "Points left in hand", fr: "Points restés en main", es: "Puntos en la mano", de: "Punkte auf der Hand" },
  { key: "eventRound", en: "Round {number} is dealt", fr: "Manche {number} distribuée", es: "Se reparte la mano {number}", de: "Runde {number} wird gegeben" },
  { key: "eventDrawStock", en: "Draws from the stock", fr: "Pioche", es: "Roba del mazo", de: "Zieht vom Stapel" },
  { key: "eventDrawDiscard", en: "Takes {card}", fr: "Prend {card}", es: "Toma {card}", de: "Nimmt {card}" },
  { key: "eventMeld", en: "Lays {count} meld(s)", fr: "Pose {count} combinaison(s)", es: "Baja {count} combinación(es)", de: "Legt {count} Kombination(en) aus" },
  { key: "eventOpening", en: "Opens with {count} meld(s), {points} points", fr: "Ouvre avec {count} combinaison(s), {points} points", es: "Abre con {count} combinación(es), {points} puntos", de: "Legt {count} Kombination(en) aus, {points} Punkte" },
  { key: "eventLayOff", en: "Adds {card}", fr: "Ajoute {card}", es: "Añade {card}", de: "Legt {card} an" },
  { key: "eventJoker", en: "Takes a joker back with {card}", fr: "Récupère un joker avec {card}", es: "Recupera un comodín con {card}", de: "Holt einen Joker mit {card}" },
  { key: "eventDiscard", en: "Discards {card}", fr: "Défausse {card}", es: "Descarta {card}", de: "Wirft {card} ab" },
  { key: "eventReshuffle", en: "The discard pile is shuffled into a new stock", fr: "La défausse est mélangée en une nouvelle pioche", es: "El descarte se baraja como nuevo mazo", de: "Der Ablagestapel wird zum neuen Stapel gemischt" },
  { key: "eventOut", en: "Goes out", fr: "Finit la manche", es: "Cierra la mano", de: "Beendet die Runde" },
  { key: "eventScored", en: "Round scored", fr: "Manche comptée", es: "Mano contada", de: "Runde gewertet" },
  { key: "stockOut", en: "The stock is empty: round over", fr: "La pioche est vide : fin de la manche", es: "El mazo se acabó: fin de la mano", de: "Der Stapel ist leer: Rundenende" },
  { key: "eventStockOut", en: "The stock is empty: the round ends", fr: "La pioche est vide : la manche s’arrête", es: "El mazo se acabó: la mano termina", de: "Der Stapel ist leer: die Runde endet" },
  { key: "momentJoker", en: "{player} takes your joker", fr: "{player} prend ton joker", es: "{player} te quita el comodín", de: "{player} nimmt deinen Joker" },
  { key: "momentLaid", en: "{player} lays a card on your meld", fr: "{player} pose une carte sur ta combinaison", es: "{player} añade una carta a tu combinación", de: "{player} legt eine Karte an deine Kombination an" },
]

/** The phrase of the end of the game: the lowest total of penalties wins. `{pseudo}` is the winner and `{points}` their total, the way the Copy page names them. */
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
