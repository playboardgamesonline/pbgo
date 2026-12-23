import type { Localized, SeedDoc } from "@pbgo/content-kit"
import { localeString, localeText } from "@pbgo/content-kit"
import { MISSION_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { MissionKey } from "../../apps/studio/schemaTypes/constants.ts"

// The name and the effect of each Mission card, which the board tells above the Mission card of the round (the kit's card hint) and names in the history. The effects are the booklet's own sentences
// (ATM Gaming's six-language rulebook, pp. 14–19), each language from its own page (French, English, Spanish, German), with the number and the arrow of the card filled in where the booklet writes one
// sentence for several cards ("X cards", "the direction of the arrow", "the numbers shown on the card"): an arrow clockwise passes to the player on the left (the rules spec's reading). Left out or mended,
// for a table online: the dealer's count aloud of 3 seconds (the table counts), "the card" of the English forehead (it may be two), "the end of the mission" of the English partner (the round) and the gender
// of the Spanish "primer baza". The booklet prints no name on a Mission card: each name is drawn from the words of its effect, in each language. What a Mission does is the engine's.

/** What a Mission card does, as the engine's `MissionKind` names it (`parity/engine.test.ts` keeps the two equal). */
export type MissionKind =
  | "pass"
  | "pass-hand"
  | "no-bet"
  | "forehead"
  | "one-more"
  | "face-up"
  | "bet-kept"
  | "together"
  | "reversed"
  | "three-seconds"
  | "first-last"
  | "blind"
  | "no-copy"
  | "partner"
  | "high-low"
  | "hot"
  | "swap"

/** A Mission card as its effect needs it: its kind, and the cards passed and their direction, the bet it forbids, or the first and last of its six hot numbers. */
export type MissionCard =
  | { kind: "pass"; count: 1 | 2 | 3; direction: "cw" | "ccw" }
  | { kind: "pass-hand"; direction: "cw" | "ccw" }
  | { kind: "no-bet"; forbidden: 0 | 1 }
  | { kind: "hot"; from: number; to: number }
  | { kind: Exclude<MissionKind, "pass" | "pass-hand" | "no-bet" | "hot"> }

/** Every Mission card, by key, in the engine's order. */
export const MISSION_CARDS: Record<MissionKey, MissionCard> = {
  "pass-1-cw-3": { kind: "pass", count: 1, direction: "cw" },
  "pass-2-ccw-4": { kind: "pass", count: 2, direction: "ccw" },
  "pass-2-cw-6": { kind: "pass", count: 2, direction: "cw" },
  "pass-3-cw-5": { kind: "pass", count: 3, direction: "cw" },
  "pass-3-ccw-7": { kind: "pass", count: 3, direction: "ccw" },
  "pass-hand-cw-5": { kind: "pass-hand", direction: "cw" },
  "pass-hand-ccw-3": { kind: "pass-hand", direction: "ccw" },
  "no-bet-1": { kind: "no-bet", forbidden: 1 },
  "no-bet-0": { kind: "no-bet", forbidden: 0 },
  "forehead-2": { kind: "forehead" },
  "forehead-1": { kind: "forehead" },
  "one-more-2": { kind: "one-more" },
  "face-up-6": { kind: "face-up" },
  "face-up-4": { kind: "face-up" },
  "bet-kept-6": { kind: "bet-kept" },
  "bet-kept-3": { kind: "bet-kept" },
  "together-6": { kind: "together" },
  "together-4": { kind: "together" },
  "reversed-6": { kind: "reversed" },
  "three-seconds-6": { kind: "three-seconds" },
  "three-seconds-5": { kind: "three-seconds" },
  "first-last-4": { kind: "first-last" },
  "first-last-6": { kind: "first-last" },
  "blind-3": { kind: "blind" },
  "blind-5": { kind: "blind" },
  "no-copy-4": { kind: "no-copy" },
  "no-copy-6": { kind: "no-copy" },
  "partner-5": { kind: "partner" },
  "partner-3": { kind: "partner" },
  "high-low-7": { kind: "high-low" },
  "high-low-5": { kind: "high-low" },
  "hot-33-38": { kind: "hot", from: 33, to: 38 },
  "hot-3-8": { kind: "hot", from: 3, to: 8 },
  "hot-47-52": { kind: "hot", from: 47, to: 52 },
  "swap-7": { kind: "swap" },
  "swap-5": { kind: "swap" },
}

const COUNTS: Record<1 | 2 | 3, Localized> = {
  1: { en: "1 card", fr: "1 carte", es: "1 carta", de: "1 Karte" },
  2: { en: "2 cards", fr: "2 cartes", es: "2 cartas", de: "2 Karten" },
  3: { en: "3 cards", fr: "3 cartes", es: "3 cartas", de: "3 Karten" },
}

/** The player a card is passed to: an arrow clockwise passes to the next player clockwise, the one on the left (the rules spec's reading of "the direction of the arrow"). */
const SIDES: Record<"cw" | "ccw", Localized> = {
  cw: { en: "left", fr: "gauche", es: "izquierda", de: "Linken" },
  ccw: { en: "right", fr: "droite", es: "derecha", de: "Rechten" },
}

/** The name of a Mission card: the booklet prints none, so each is drawn from the words of its effect in the booklet (pp. 14–19), in each language. */
export function missionNameOf(card: MissionCard): Localized {
  switch (card.kind) {
    case "pass": {
      const n = COUNTS[card.count]
      return { en: `Give ${n.en}`, fr: `Donner ${n.fr}`, es: `Dar ${n.es}`, de: `${n.de} weitergeben` }
    }
    case "pass-hand":
      return { en: "Give all your cards", fr: "Donner toutes ses cartes", es: "Dar todas tus cartas", de: "Alle Karten weitergeben" }
    case "no-bet":
      return { en: `Forbidden to bet ${card.forbidden}`, fr: `Pari de ${card.forbidden} interdit`, es: `Apuesta de ${card.forbidden} prohibida`, de: `Vorhersage von ${card.forbidden} verboten` }
    case "forehead":
      return { en: "On the forehead", fr: "Sur le front", es: "En la frente", de: "An der Stirn" }
    case "one-more":
      return { en: "One random card", fr: "Une carte au hasard", es: "Una carta al azar", de: "Eine zusätzliche Karte" }
    case "face-up":
      return { en: "Cards face up", fr: "Cartes face visible", es: "Cartas boca arriba", de: "Offene Karten" }
    case "bet-kept":
      return { en: "Successful bet", fr: "Pari réussi", es: "Apuesta acertada", de: "Vorhersage genau getroffen" }
    case "together":
      return { en: "Simultaneously", fr: "En même temps", es: "Al mismo tiempo", de: "Gleichzeitig" }
    case "reversed":
      return { en: "Values reversed", fr: "Valeurs inversées", es: "Valores invertidos", de: "Umgekehrte Werte" }
    case "three-seconds":
      return { en: "3 seconds", fr: "3 secondes", es: "3 segundos", de: "3 Sekunden" }
    case "first-last":
      return { en: "First and/or last trick", fr: "Premier et/ou dernier pli", es: "Primera y/o última baza", de: "Erster und/oder letzter Stich" }
    case "blind":
      return { en: "Blind", fr: "À l’aveugle", es: "A ciegas", de: "Blind" }
    case "no-copy":
      return { en: "No copying", fr: "Pas de copie", es: "Sin copiar", de: "Nicht kopieren" }
    case "partner":
      return { en: "Chosen player", fr: "Joueur désigné", es: "Jugador elegido", de: "Gewählter Spieler" }
    case "high-low":
      return { en: "Highest or lowest", fr: "La plus forte ou la plus faible", es: "La más alta o la más baja", de: "Höchste oder niedrigste" }
    case "hot":
      return { en: "Hot numbers", fr: "Numéros chauds", es: "Números picantes", de: "Heiße Zahlen" }
    case "swap":
      return { en: "Exchange", fr: "Échange", es: "Intercambio", de: "Tausch" }
  }
}

/** What a Mission card does: the booklet's own sentence (pp. 14–19), in each language from its own page, with the number and the direction printed on the card filled in where the booklet says "X" or "the direction of the arrow". */
export function missionEffectOf(card: MissionCard): Localized {
  switch (card.kind) {
    case "pass": {
      const n = COUNTS[card.count]
      const side = SIDES[card.direction]
      return {
        en: `After betting – Each player gives ${n.en} to the player on their ${side.en}.`,
        fr: `Après les paris – Chaque joueur donne ${n.fr} au joueur à sa ${side.fr}.`,
        es: `Después de las apuestas – Cada jugador da ${n.es} al jugador a su ${side.es}.`,
        de: `Nach den Vorhersagen – Jeder Spieler gibt ${n.de} an den Spieler zu seiner ${side.de} weiter.`,
      }
    }
    case "pass-hand": {
      const side = SIDES[card.direction]
      return {
        en: `After betting – Each player gives all of their cards to the player on their ${side.en}.`,
        fr: `Après les paris – Chaque joueur donne l’intégralité de ses cartes au joueur à sa ${side.fr}.`,
        es: `Después de las apuestas – Cada jugador da todas sus cartas al jugador de su ${side.es}.`,
        de: `Nach den Vorhersagen – Jeder Spieler gibt all seine Karten an seinen Nebenmann zu seiner ${side.de} weiter.`,
      }
    }
    case "no-bet":
      return {
        en: `Forbidden to bet ${card.forbidden}.`,
        fr: `Interdiction d’annoncer un pari de ${card.forbidden}.`,
        es: `Prohibido anunciar una apuesta de ${card.forbidden}.`,
        de: `Es ist verboten, eine Vorhersage von ${card.forbidden} zu treffen.`,
      }
    case "forehead":
      return {
        en: "Before betting and without looking at their cards – Each player places their cards on their forehead, then reveals them to themself after making their bet.",
        fr: "Avant les paris et sans regarder ses cartes – Chaque joueur place ses cartes sur son front puis les découvre après son pari.",
        es: "Antes de las apuestas y sin mirar sus cartas – Cada jugador coloca las cartas en su frente y las mira solo después de apostar.",
        de: "Vor der Vorhersage und ohne die Karten anzuschauen – Jeder Spieler hält seine Karten offen an die Stirn und sieht sie erst nach seiner Vorhersage an.",
      }
    case "one-more":
      return {
        en: "After betting – Each player draws a random card and adds it to their hand. The bets are therefore placed on 3 cards instead of 2.",
        fr: "Après les paris – Chaque joueur pioche une carte au hasard et l’ajoute à son jeu. Les paris se font donc sur 3 cartes et non 2.",
        es: "Después de las apuestas – Cada jugador roba una carta al azar y la añade a su mano. Las apuestas se hacen teniendo en cuenta que hay 3 cartas.",
        de: "Nach der Vorhersage – Jeder Spieler zieht eine zusätzliche Karte und nimmt sie auf die Hand. Es wird daher auf 3 Karten und nicht auf 2 gesetzt.",
      }
    case "face-up":
      return {
        en: "After betting – Each player places their cards face up in front of them.",
        fr: "Après les paris – Chaque joueur place ses cartes face visible devant lui.",
        es: "Después de las apuestas – Todos los jugadores revelan sus cartas boca arriba, colocándolas delante de ellos.",
        de: "Nach den Vorhersagen – Jeder Spieler legt seine Karten offen vor sich hin.",
      }
    case "bet-kept":
      return {
        en: "Successful bet? The player discards as many Pilis as the value of their bet.",
        fr: "Pari réussi ? Le joueur défausse autant de Pilis que la valeur de son pari.",
        es: "¿Apuesta acertada? El jugador descarta tantos Pilis como el valor de su apuesta.",
        de: "Vorhersage genau getroffen? Der Spieler darf so viele Pilis zurückgeben, wie er Stiche gemacht hat.",
      }
    case "together":
      return {
        en: "For each trick, players play their cards simultaneously.",
        fr: "À chaque pli, les joueurs jouent leurs cartes en même temps.",
        es: "En cada baza, los jugadores juegan sus cartas al mismo tiempo.",
        de: "Bei jedem Stich spielen alle Spieler ihre Karten gleichzeitig.",
      }
    case "reversed":
      return {
        en: "All card values are reversed: 55 becomes the weakest and 1 becomes the strongest.",
        fr: "Toutes les valeurs sont inversées : le 55 devient le plus faible et le 1 le plus fort.",
        es: "Todos los valores se invierten: el 55 se convierte en el más bajo y el 1 en el más alto.",
        de: "Alle Werte sind umgekehrt: 55 ist die schwächste und 1 die stärkste Karte.",
      }
    case "three-seconds":
      return {
        en: "Players have only 3 seconds to look at their cards before betting.",
        fr: "Les joueurs ont seulement 3 secondes pour regarder leurs cartes avant de parier.",
        es: "Los jugadores tienen solo 3 segundos para mirar sus cartas antes de apostar.",
        de: "Die Spieler haben nur 3 Sekunden Zeit, um ihre Karten anzuschauen, bevor sie ihre Vorhersage treffen.",
      }
    case "first-last":
      return {
        en: "Players who win the first and/or last trick receive 1 Pili as a penalty.",
        fr: "Les joueurs qui remportent le premier et/ou le dernier pli reçoivent un Pili en pénalité.",
        es: "Los jugadores que ganan la primera y/o la última baza reciben un Pili de penalización.",
        de: "Spieler, die den ersten und/oder den letzten Stich gewinnen, erhalten 1 Pili als Strafe.",
      }
    case "blind":
      return {
        en: "Players have 5 seconds to look at their cards, then place them face down: bets and tricks are played blind.",
        fr: "Les joueurs ont 5 secondes pour regarder leurs cartes, puis les posent face cachée : les paris et les plis se font à l’aveugle.",
        es: "Los jugadores tienen 5 segundos para mirar sus cartas y luego las colocan boca abajo: las apuestas y las bazas se juegan a ciegas.",
        de: "Die Spieler haben 5 Sekunden Zeit, um ihre Karten anzusehen, dann legen sie sie verdeckt ab: Der Rest der Runde wird blind gespielt.",
      }
    case "no-copy":
      return {
        en: "It is forbidden to copy the previous player’s bet.",
        fr: "Interdiction de copier le pari du joueur précédent.",
        es: "Está prohibido copiar la apuesta del jugador anterior.",
        de: "Es ist verboten, die Vorhersage des vorherigen Spielers zu kopieren.",
      }
    case "partner":
      return {
        en: "After betting – Each player selects another player. At the end of the round, each player receives their own Pilis plus those of the chosen player (the same player can be chosen multiple times).",
        fr: "Après les paris – Chaque joueur désigne un autre joueur. À la fin de la manche, chaque joueur reçoit ses propres Pilis + ceux du joueur désigné (un même joueur peut être désigné plusieurs fois).",
        es: "Después de las apuestas – Cada jugador elige a otro jugador. Al final de la ronda, cada jugador recibe sus propios Pilis + los del jugador que haya elegido (un mismo jugador puede ser elegido varias veces).",
        de: "Nach den Vorhersagen – Jeder Spieler wählt einen anderen Spieler. Am Ende der Runde erhält jeder Spieler seine eigenen Pilis plus die des gewählten Spielers (ein Spieler kann mehrfach gewählt werden).",
      }
    case "high-low":
      return {
        en: "Players must ALWAYS play either their highest or lowest card.",
        fr: "Les joueurs doivent TOUJOURS jouer leur carte la plus forte ou la plus faible.",
        es: "Los jugadores SIEMPRE deben jugar su carta más alta o la más baja.",
        de: "Die Spieler müssen IMMER ihre höchste oder niedrigste Karte spielen.",
      }
    case "hot":
      return {
        en: `Players who win a trick containing one of the numbers from ${card.from} to ${card.to} receive 1 Pili as a penalty.`,
        fr: `Les joueurs remportant un pli contenant l’un des numéros de ${card.from} à ${card.to} reçoivent un Pili en pénalité.`,
        es: `Los jugadores que ganen una baza que contenga una de las cartas del ${card.from} al ${card.to} reciben un Pili de penalización.`,
        de: `Spieler, die einen Stich mit einer der Zahlen von ${card.from} bis ${card.to} gewinnen, erhalten 1 Pili als Strafe.`,
      }
    case "swap":
      return {
        en: "Each time a player wins a trick, they exchange one card with a player of their choice. Both players choose the card they want to give.",
        fr: "Chaque fois qu’un joueur remporte un pli, il échange une carte avec le joueur de son choix. Chacun des deux joueurs choisit la carte qu’il souhaite donner.",
        es: "Cada vez que un jugador gana una baza, intercambia una carta con otro jugador de su elección. Ambos pueden elegir qué carta quieren intercambiar.",
        de: "Jedes Mal, wenn ein Spieler einen Stich gewinnt, tauscht er eine Karte mit einem Spieler seiner Wahl. Beide Spieler wählen die Karte, die sie abgeben möchten.",
      }
  }
}

/** The `_id` of a Mission card: `mission-forehead-2`. */
export const missionId = (key: MissionKey) => `mission-${key}`

/** The seed documents of the 36 Mission cards, in the engine's order: the English game key, the name and the effect; the face comes with the art. */
export function buildMissions(): SeedDoc[] {
  return MISSION_KEYS.map((key) => ({
    _id: missionId(key),
    _type: "mission",
    key,
    name: localeString(missionNameOf(MISSION_CARDS[key])),
    effect: localeText(missionEffectOf(MISSION_CARDS[key])),
  }))
}
