import type { Localized, SeedDoc } from "@pbgo/content-kit"
import { localeString, localeText } from "@pbgo/content-kit"
import { MISSION_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { MissionKey } from "../../apps/studio/schemaTypes/constants.ts"

// The name and the effect of each Mission card, which the board tells above the Mission card of the round (the kit's card hint) and names in the history. The booklet prints no name on a Mission card: the
// names are the rules spec's (docs/games/pili-pili/rules.md, "Standard missions" and "Expert missions"), in English, and the content agent's in French, Spanish and German. The effects are written in our own
// short words from the booklet's six-language effects (pp. 14–19), each language from the booklet's own page in it (French, English, Spanish, German), with the readings the rules spec settled: an arrow
// clockwise passes to the player on the left. The dealer's count aloud of Three seconds is left out: the table counts. All of it is for the owner to read. What a Mission does is the engine's.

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
  1: { en: "one card", fr: "une carte", es: "una carta", de: "eine Karte" },
  2: { en: "two cards", fr: "deux cartes", es: "dos cartas", de: "zwei Karten" },
  3: { en: "three cards", fr: "trois cartes", es: "tres cartas", de: "drei Karten" },
}

/** The player a card is passed to: an arrow clockwise passes to the next player clockwise, the one on the left (the rules spec's reading of "the arrow's direction"). */
const SIDES: Record<"cw" | "ccw", Localized> = {
  cw: { en: "left", fr: "gauche", es: "izquierda", de: "Linken" },
  ccw: { en: "right", fr: "droite", es: "derecha", de: "Rechten" },
}

/** The name of a Mission card: the rules spec's in English. */
export function missionNameOf(card: MissionCard): Localized {
  switch (card.kind) {
    case "pass": {
      const n = COUNTS[card.count]
      return { en: `Pass ${n.en}`, fr: `Passer ${n.fr}`, es: `Pasar ${n.es}`, de: `${n.de.charAt(0).toUpperCase()}${n.de.slice(1)} weitergeben` }
    }
    case "pass-hand":
      return { en: "Pass the hand", fr: "Passer sa main", es: "Pasar la mano", de: "Hand weitergeben" }
    case "no-bet":
      return { en: `No bet of ${card.forbidden}`, fr: `Pas de pari de ${card.forbidden}`, es: `Sin apuesta de ${card.forbidden}`, de: `Keine Vorhersage von ${card.forbidden}` }
    case "forehead":
      return { en: "Forehead", fr: "Sur le front", es: "En la frente", de: "An der Stirn" }
    case "one-more":
      return { en: "One more card", fr: "Une carte de plus", es: "Una carta más", de: "Eine Karte mehr" }
    case "face-up":
      return { en: "Cards face up", fr: "Cartes visibles", es: "Cartas boca arriba", de: "Offene Karten" }
    case "bet-kept":
      return { en: "Bet kept, Pilis back", fr: "Pari tenu, Pilis rendus", es: "Apuesta cumplida, Pilis devueltos", de: "Vorhersage getroffen, Pilis zurück" }
    case "together":
      return { en: "Together", fr: "Tous ensemble", es: "Todos a la vez", de: "Alle zugleich" }
    case "reversed":
      return { en: "Reversed", fr: "Valeurs inversées", es: "Valores invertidos", de: "Umgekehrte Werte" }
    case "three-seconds":
      return { en: "Three seconds", fr: "Trois secondes", es: "Tres segundos", de: "Drei Sekunden" }
    case "first-last":
      return { en: "First and last", fr: "Premier et dernier", es: "Primera y última", de: "Erster und letzter" }
    case "blind":
      return { en: "Blind", fr: "À l’aveugle", es: "A ciegas", de: "Blind gespielt" }
    case "no-copy":
      return { en: "No copy", fr: "Pas de copie", es: "Sin copiar", de: "Nicht nachmachen" }
    case "partner":
      return { en: "Partner", fr: "Partenaire", es: "Compañero", de: "Partnerwahl" }
    case "high-low":
      return { en: "Highest or lowest", fr: "La plus forte ou la plus faible", es: "La más alta o la más baja", de: "Höchste oder niedrigste" }
    case "hot":
      return { en: "Hot numbers", fr: "Numéros chauds", es: "Números picantes", de: "Heiße Zahlen" }
    case "swap":
      return { en: "Swap", fr: "Échange", es: "Intercambio", de: "Tausch" }
  }
}

/** What a Mission card does, in our own short words from the booklet's effects (pp. 14–19). */
export function missionEffectOf(card: MissionCard): Localized {
  switch (card.kind) {
    case "pass": {
      const n = COUNTS[card.count]
      const side = SIDES[card.direction]
      return {
        en: `After the bets, each player gives ${n.en} of their choice to the player on their ${side.en}.`,
        fr: `Après les paris, chaque joueur donne ${n.fr} de son choix au joueur à sa ${side.fr}.`,
        es: `Después de las apuestas, cada jugador da ${n.es} a su elección al jugador de su ${side.es}.`,
        de: `Nach den Vorhersagen gibt jeder Spieler ${n.de} seiner Wahl an den Spieler zu seiner ${side.de}.`,
      }
    }
    case "pass-hand": {
      const side = SIDES[card.direction]
      return {
        en: `After the bets, each player gives their whole hand to the player on their ${side.en}.`,
        fr: `Après les paris, chaque joueur donne toute sa main au joueur à sa ${side.fr}.`,
        es: `Después de las apuestas, cada jugador da toda su mano al jugador de su ${side.es}.`,
        de: `Nach den Vorhersagen gibt jeder Spieler seine ganze Hand an den Spieler zu seiner ${side.de}.`,
      }
    }
    case "no-bet":
      return {
        en: `No player may bet ${card.forbidden}.`,
        fr: `Aucun joueur ne peut parier ${card.forbidden}.`,
        es: `Ningún jugador puede apostar ${card.forbidden}.`,
        de: `Niemand darf ${card.forbidden} vorhersagen.`,
      }
    case "forehead":
      return {
        en: "Before betting, each player holds their cards to their forehead without looking: they see everyone’s cards but their own, and look at theirs once they have bet.",
        fr: "Avant les paris, chaque joueur pose ses cartes sur son front sans les regarder : il voit celles des autres, pas les siennes, et ne les découvre qu’après avoir parié.",
        es: "Antes de apostar, cada jugador se pone las cartas en la frente sin mirarlas: ve las de los demás, no las suyas, y solo las mira después de apostar.",
        de: "Vor der Vorhersage hält jeder Spieler seine Karten ungesehen an die Stirn: Er sieht die Karten der anderen, nicht seine eigenen, und schaut sie erst nach seiner Vorhersage an.",
      }
    case "one-more":
      return {
        en: "After the bets, each player draws one more card at random: you bet on two cards and play three tricks.",
        fr: "Après les paris, chaque joueur pioche une carte de plus au hasard : on parie sur deux cartes et on joue trois plis.",
        es: "Después de las apuestas, cada jugador roba una carta más al azar: se apuesta con dos cartas y se juegan tres bazas.",
        de: "Nach den Vorhersagen zieht jeder Spieler zufällig eine Karte mehr: Vorhergesagt wird mit zwei Karten, gespielt werden drei Stiche.",
      }
    case "face-up":
      return {
        en: "After the bets, each player lays their cards face up in front of them.",
        fr: "Après les paris, chaque joueur pose ses cartes face visible devant lui.",
        es: "Después de las apuestas, cada jugador pone sus cartas boca arriba delante de sí.",
        de: "Nach den Vorhersagen legt jeder Spieler seine Karten offen vor sich aus.",
      }
    case "bet-kept":
      return {
        en: "A player who wins exactly their bet discards as many Pilis as they bet.",
        fr: "Un joueur qui réussit exactement son pari défausse autant de Pilis que la valeur de son pari.",
        es: "Un jugador que acierta exactamente su apuesta descarta tantos Pilis como el valor de su apuesta.",
        de: "Wer seine Vorhersage genau trifft, gibt so viele Pilis zurück, wie er vorhergesagt hat.",
      }
    case "together":
      return {
        en: "In each trick, all the players play their card at the same time.",
        fr: "À chaque pli, tous les joueurs jouent leur carte en même temps.",
        es: "En cada baza, todos los jugadores juegan su carta a la vez.",
        de: "Bei jedem Stich spielen alle Spieler ihre Karte gleichzeitig.",
      }
    case "reversed":
      return {
        en: "Every value is reversed: 55 is the weakest card and 1 the strongest.",
        fr: "Toutes les valeurs sont inversées : le 55 est la carte la plus faible et le 1 la plus forte.",
        es: "Todos los valores se invierten: el 55 es la carta más baja y el 1 la más alta.",
        de: "Alle Werte sind umgekehrt: 55 ist die schwächste Karte und 1 die stärkste.",
      }
    case "three-seconds":
      return {
        en: "Players have only three seconds to look at their cards before betting.",
        fr: "Les joueurs n’ont que trois secondes pour regarder leurs cartes avant de parier.",
        es: "Los jugadores solo tienen tres segundos para mirar sus cartas antes de apostar.",
        de: "Die Spieler haben nur drei Sekunden, um ihre Karten vor der Vorhersage anzusehen.",
      }
    case "first-last":
      return {
        en: "The players who win the first trick and the last trick each take one Pili.",
        fr: "Les joueurs qui remportent le premier pli et le dernier pli prennent chacun un Pili.",
        es: "Los jugadores que ganan la primera baza y la última reciben un Pili cada uno.",
        de: "Wer den ersten und wer den letzten Stich gewinnt, erhält je einen Pili.",
      }
    case "blind":
      return {
        en: "Players have five seconds to look at their cards, then lay them face down: the bets and the tricks are played blind.",
        fr: "Les joueurs ont cinq secondes pour regarder leurs cartes, puis les posent face cachée : paris et plis se jouent à l’aveugle.",
        es: "Los jugadores tienen cinco segundos para mirar sus cartas y luego las ponen boca abajo: las apuestas y las bazas se juegan a ciegas.",
        de: "Die Spieler haben fünf Sekunden, um ihre Karten anzusehen, dann legen sie sie verdeckt ab: Vorhersagen und Stiche werden blind gespielt.",
      }
    case "no-copy":
      return {
        en: "No player may bet the same as the player who bet just before them.",
        fr: "Aucun joueur ne peut faire le même pari que le joueur qui a parié juste avant lui.",
        es: "Ningún jugador puede hacer la misma apuesta que el jugador que apostó justo antes.",
        de: "Niemand darf dasselbe vorhersagen wie der Spieler direkt vor ihm.",
      }
    case "partner":
      return {
        en: "After the bets, each player picks another player: at the end of the round, they take their own Pilis plus that player’s. A player may be picked by several.",
        fr: "Après les paris, chaque joueur désigne un autre joueur : en fin de manche, il prend ses propres Pilis plus ceux du joueur désigné. Un joueur peut être désigné plusieurs fois.",
        es: "Después de las apuestas, cada jugador elige a otro jugador: al final de la ronda, recibe sus propios Pilis más los del jugador elegido. Un jugador puede ser elegido varias veces.",
        de: "Nach den Vorhersagen wählt jeder Spieler einen anderen: Am Ende der Runde erhält er seine eigenen Pilis plus die des gewählten Spielers. Ein Spieler kann mehrfach gewählt werden.",
      }
    case "high-low":
      return {
        en: "Players must always play the highest or the lowest card of their hand.",
        fr: "Les joueurs doivent toujours jouer la carte la plus forte ou la plus faible de leur main.",
        es: "Los jugadores siempre deben jugar la carta más alta o la más baja de su mano.",
        de: "Die Spieler müssen immer die höchste oder die niedrigste Karte ihrer Hand spielen.",
      }
    case "hot":
      return {
        en: `A player who wins a trick holding one of the numbers ${card.from} to ${card.to} takes one Pili.`,
        fr: `Un joueur qui remporte un pli contenant l’un des numéros de ${card.from} à ${card.to} prend un Pili.`,
        es: `Un jugador que gana una baza con uno de los números del ${card.from} al ${card.to} recibe un Pili.`,
        de: `Wer einen Stich mit einer der Zahlen von ${card.from} bis ${card.to} gewinnt, erhält einen Pili.`,
      }
    case "swap":
      return {
        en: "Each time a player wins a trick, they swap a card with the player of their choice; each of the two chooses the card they give.",
        fr: "Chaque fois qu’un joueur remporte un pli, il échange une carte avec le joueur de son choix ; chacun des deux choisit la carte qu’il donne.",
        es: "Cada vez que un jugador gana una baza, intercambia una carta con el jugador que elija; cada uno de los dos elige la carta que da.",
        de: "Immer wenn ein Spieler einen Stich gewinnt, tauscht er eine Karte mit einem Spieler seiner Wahl; jeder der beiden wählt die Karte, die er abgibt.",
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
