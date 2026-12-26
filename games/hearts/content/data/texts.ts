import { localeString, localeText, type SeedDoc } from "@pbgo/content-kit"

export const TEXTS_ID = "texts"

/** A word of the game in the four languages: the traditional words of each language for the game (a trick is "pli", "baza", "Stich"; a round "manche", "ronda", "Runde"; shooting the moon is "grand chelem" in French). */
export type Word = { en: string; fr: string; es: string; de: string }

/** The `_key` of an item of `engineTexts`, as the Copy page of the gamemaster writes it (every character outside letters, digits, `_` and `-` becomes `_`). */
const engineTextKey = (key: string) => key.replace(/[^A-Za-z0-9_-]/g, "_")

/** The words the engine names by key instead of carrying them: its three options and the score line of the end screen. `parity/engine.test.ts` keeps this list equal to what `engineTextKeys` asks of the engine. */
export const ENGINE_TEXTS: (Word & { key: string })[] = [
  { key: "option.target.label", en: "Points to end the game", fr: "Points de fin de partie", es: "Puntos para terminar", de: "Punkte bis Spielende" },
  { key: "option.target.help", en: "The game ends after the round that takes a player to this total; the lowest total wins.", fr: "La partie s’arrête après la manche où un joueur atteint ce total ; le plus petit total gagne.", es: "La partida termina tras la ronda en que alguien llega a este total; gana el total más bajo.", de: "Das Spiel endet nach der Runde, in der jemand diese Summe erreicht; die niedrigste Summe gewinnt." },
  { key: "option.moon.label", en: "Shooting the moon", fr: "Grand chelem", es: "Disparar a la luna", de: "Den Mond schießen" },
  { key: "option.moon.help", en: "Taking every heart and the queen of spades gives 26 points to each of the others.", fr: "Prendre tous les cœurs et la dame de pique donne 26 points à chacun des autres.", es: "Llevarse todos los corazones y la reina de picas da 26 puntos a cada uno de los demás.", de: "Wer alle Herzen und die Pik-Dame nimmt, gibt jedem anderen 26 Punkte." },
  { key: "option.turnSeconds.label", en: "Seconds per turn", fr: "Secondes par tour", es: "Segundos por turno", de: "Sekunden pro Zug" },
  { key: "option.turnSeconds.help", en: "0: no clock. Otherwise a card is played for the player when the time is up.", fr: "0 : pas de chrono. Sinon une carte est jouée pour le joueur à la fin du temps.", es: "0: sin reloj. Si no, se juega una carta por el jugador al acabarse el tiempo.", de: "0: keine Uhr. Sonst wird bei Zeitablauf eine Karte für den Spieler gespielt." },
  { key: "score.round", en: "Round {number}", fr: "Manche {number}", es: "Ronda {number}", de: "Runde {number}" },
]

/** The messages of the codes the binding lists in `ERROR_CODES` (`src/lib/site.ts`): the rules only Hearts can explain. A player meets one through a screen that is out of date only. */
export const ERROR_MESSAGES: (Word & { code: string })[] = [
  { code: "INVALID_PASS", en: "Choose exactly 3 different cards to give.", fr: "Choisis exactement 3 cartes différentes à donner.", es: "Elige exactamente 3 cartas distintas para dar.", de: "Wähle genau 3 verschiedene Karten zum Weitergeben." },
  { code: "MUST_LEAD_TWO_OF_CLUBS", en: "The first trick of a round starts with the 2 of clubs.", fr: "Le premier pli d’une manche commence par le 2 de trèfle.", es: "La primera baza de la ronda empieza con el 2 de tréboles.", de: "Der erste Stich einer Runde beginnt mit der Kreuz 2." },
  { code: "MUST_FOLLOW_SUIT", en: "You hold the lead suit: play a card of that suit.", fr: "Tu as la couleur demandée : joue une carte de cette couleur.", es: "Tienes el palo de salida: juega una carta de ese palo.", de: "Du hast die angespielte Farbe: Spiele eine Karte dieser Farbe." },
  { code: "NO_POINTS_FIRST_TRICK", en: "No heart and no queen of spades on the first trick.", fr: "Ni cœur ni dame de pique au premier pli.", es: "Ni corazones ni la reina de picas en la primera baza.", de: "Kein Herz und keine Pik-Dame im ersten Stich." },
  { code: "HEARTS_NOT_BROKEN", en: "Hearts cannot be led until a heart has been played.", fr: "On ne peut pas entamer à cœur tant qu’aucun cœur n’a été joué.", es: "No se puede salir con corazones hasta que se haya jugado uno.", de: "Herz darf erst angespielt werden, wenn ein Herz gefallen ist." },
]

/**
 * The words of the board: the fields of the Board tab of `texts` (`WORD_FIELDS` of `src/lib/words.ts` and `BOARD_WORD_TITLES` of the Studio, which `board-words.test.ts` keeps equal to this list). The
 * `{placeholders}` are filled in by the board: `{count}` a number of points or of cards, `{number}` a round, `{player}` a player's name, `{suit}` the name of a suit, `{rank}` the name or the figure of a rank, `{card}` the
 * spoken name of a card, `{points}` a number of points. The board speaks to a player as "tu", like the other games.
 */
export const BOARD_WORDS: (Word & { key: string })[] = [
  { key: "start", en: "Dodge the hearts!", fr: "Évite les cœurs !", es: "¡Esquiva los corazones!", de: "Weich den Herzen aus!" },
  { key: "toPoints", en: "Game to {count} points", fr: "Partie en {count} points", es: "Partida a {count} puntos", de: "Spiel bis {count} Punkte" },
  { key: "roundNumber", en: "Round {number}", fr: "Manche {number}", es: "Ronda {number}", de: "Runde {number}" },
  { key: "passLeft", en: "Pass to the left", fr: "Passe à gauche", es: "Pasa a la izquierda", de: "Nach links geben" },
  { key: "passRight", en: "Pass to the right", fr: "Passe à droite", es: "Pasa a la derecha", de: "Nach rechts geben" },
  { key: "passAcross", en: "Pass across", fr: "Passe en face", es: "Pasa enfrente", de: "Gegenüber geben" },
  { key: "passHold", en: "No passing", fr: "Pas de passe", es: "Sin pase", de: "Kein Tausch" },
  { key: "passPick", en: "Choose {count} cards to give", fr: "Choisis {count} cartes à donner", es: "Elige {count} cartas para dar", de: "Wähle {count} Karten zum Weitergeben" },
  { key: "passChange", en: "You can still change your cards", fr: "Tu peux encore changer tes cartes", es: "Aún puedes cambiar tus cartas", de: "Du kannst deine Karten noch ändern" },
  { key: "passTo", en: "Give the cards to {player}", fr: "Donner les cartes à {player}", es: "Dar las cartas a {player}", de: "Karten an {player} geben" },
  { key: "hasPassed", en: "Cards given", fr: "Cartes données", es: "Cartas dadas", de: "Karten gegeben" },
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
  { key: "roundPoints", en: "{points} this round", fr: "{points} cette manche", es: "{points} esta ronda", de: "{points} diese Runde" },
  { key: "heartsBroken", en: "Hearts broken", fr: "Cœurs ouverts", es: "Corazones abiertos", de: "Herz ist offen" },
  { key: "moonShot", en: "{player} shot the moon!", fr: "{player} fait le grand chelem !", es: "¡{player} disparó a la luna!", de: "{player} hat den Mond geschossen!" },
  { key: "eventRound", en: "Round {number} is dealt", fr: "Manche {number} distribuée", es: "Se reparte la ronda {number}", de: "Runde {number} wird gegeben" },
  { key: "eventPassed", en: "The cards are passed", fr: "Les cartes sont passées", es: "Se pasan las cartas", de: "Die Karten werden weitergegeben" },
  { key: "eventPlay", en: "Plays {card}", fr: "Joue {card}", es: "Juega {card}", de: "Spielt {card}" },
  { key: "eventHearts", en: "Breaks hearts", fr: "Ouvre les cœurs", es: "Abre los corazones", de: "Öffnet Herz" },
  { key: "eventTrick", en: "Wins the trick (+{points})", fr: "Remporte le pli (+{points})", es: "Gana la baza (+{points})", de: "Gewinnt den Stich (+{points})" },
  { key: "eventMoon", en: "Shoots the moon", fr: "Fait le grand chelem", es: "Dispara a la luna", de: "Schießt den Mond" },
  { key: "eventScored", en: "Round {number} is scored", fr: "Manche {number} comptée", es: "Ronda {number} contada", de: "Runde {number} gewertet" },
  { key: "momentQueen", en: "{player} gives you the queen of spades", fr: "{player} te refile la dame de pique", es: "{player} te endosa la reina de picas", de: "{player} schiebt dir die Pik-Dame zu" },
  { key: "momentPassed", en: "{player} passes you 3 cards", fr: "{player} te passe 3 cartes", es: "{player} te pasa 3 cartas", de: "{player} gibt dir 3 Karten" },
]

/** The phrase of the end of the game: the lowest total wins. `{pseudo}` is the winner and `{points}` their total, the way the Copy page names them. */
export const VICTORY_PHRASES: Record<keyof Word, string[]> = {
  en: ["The fewest points win, and this time it’s {pseudo} ({points} pts)"],
  fr: ["Le moins de points l’emporte, et cette fois c’est {pseudo} ({points} pts)"],
  es: ["Gana quien tiene menos puntos, y esta vez es {pseudo} ({points} pts)"],
  de: ["Die wenigsten Punkte gewinnen, und diesmal ist es {pseudo} ({points} Pkt.)"],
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
