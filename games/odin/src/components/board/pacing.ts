import type { Face, OdinEvent } from "@odin/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. A card takes about as long as it needs to land, a pass is quick, a hand dealt takes the time its cards take to come in. The Pace folder of the
 * debug panel edits these (`scene.tsx` binds them with `useSettings`); nothing here moves anything, it only says when.
 */
export const PACE_SETTINGS = {
  /** A hand dealt: the set left on the table goes back, and the cards come in to every hand. The numbers of this file are Odin's own where its cards ask for it: they are small and fly a short way, so a card lands sooner and a play is quicker than the kit's */
  deal: 1,
  /** The colours out at two players: nothing moves */
  out: PACE.quiet,
  /** A round started: the cards fly from the hand to the middle */
  lead: 0.6,
  /** A play on the set in the middle: the cards fly to the middle, then the card taken back to its hand and the rest to the discard */
  play: 0.85,
  /** A pass: nothing moves, the plate says it */
  pass: PACE.quiet,
  /** The round is over: the set in the middle goes to the discard */
  cleared: PACE.tidy,
  /** The hand is over, and the game: the points on the plates */
  end: PACE.roundEnd,
  over: PACE.over,
  /** How long after the cards of a play set out the cards of the set they beat leave the middle */
  leave: 0.3,
  /** How long a card needs to land once it has set out: a move is over when the last card has landed */
  landing: 0.55,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  deal: ["hand dealt (s)", 0, 4, 0.05],
  out: ["colours out (s)", 0, 2, 0.05],
  lead: ["round started (s)", 0, 3, 0.05],
  play: ["set played (s)", 0, 3, 0.05],
  pass: ["pass (s)", 0, 2, 0.05],
  cleared: ["round over (s)", 0, 3, 0.05],
  end: ["hand over (s)", 0, 3, 0.05],
  over: ["game over (s)", 0, 2, 0.05],
  leave: ["set beaten leaves after (s)", 0, 2, 0.05],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

/** How long each thing that happened keeps the table busy, in seconds */
function beatOf(event: OdinEvent): number {
  return PACE_SETTINGS[event.kind]
}

/** A card that came into the middle with the last move: who played it, and when it sets out of their hand */
export type Arrival = { by: string; delay: number }

/** A card that left the middle with the last move: to the discard, to the hand of the player who took it back (`to`, a player's id), or back to where the hands are dealt from when a new hand gathers every card (`deal`), and when it sets out */
export type Departure = { face: Face; to: "discard" | "deal" | (string & {}); delay: number }

export type Timeline = Pace & {
  /** Where each card that came into the middle with the last move comes from, and when, by card id */
  entrances: Map<number, Arrival>
  /** The cards that left the middle with the last move, where to and when */
  departures: Departure[]
  /** The last move dealt a hand: the cards of the hands come in from where they are dealt */
  dealt: boolean
}

/**
 * When each thing of the last move happens, from the lines of the log (`useGameLog`): the log says what happened and in what order, the board decides how long each takes (`paceOf`). The view is drawn at once and is what is there; this is what the board waits
 * with: the cards of a play fly to the middle, then the set they beat leaves it, its card taken back to the hand of the player who took it and the rest to the discard, and the words that say how the move ended wait for it to end. With `instant` (the visitor
 * asks for less motion) nothing waits and nothing flies.
 *
 * What the set in the middle was before a move is read from the log too: the cards of the last round started or set played before it (a round cleared or a hand dealt empties it). The card taken back is named by its key in the log (it is in a hidden hand after
 * the move), and found by it among the cards of that set, which were all face up.
 */
export function timelineOf(lines: readonly LogLine<OdinEvent>[], instant = false): Timeline {
  const entrances = new Map<number, Arrival>()
  const departures: Departure[] = []
  let dealt = false
  const P = PACE_SETTINGS
  // the set in the middle before each event, from the start of the log: only the one before the last move is used
  let middle: Face[] = []
  const before = new Map<OdinEvent, Face[]>()
  for (const { event } of lines) {
    before.set(event, middle)
    if (event.kind === "lead" || event.kind === "play") middle = event.cards
    else if (event.kind === "cleared" || event.kind === "deal") middle = []
  }
  const pace = paceOf(lines, { beat: beatOf, landing: P.landing, instant }, (event, cursor) => {
    switch (event.kind) {
      case "deal":
        dealt = true
        // the set left in the middle by the hand that ended goes back with every other card to be shuffled, and the hands come in
        for (const card of before.get(event) ?? []) departures.push({ face: card, to: "deal", delay: cursor.land() })
        cursor.land()
        break
      case "lead":
        for (const card of event.cards) entrances.set(card.id, { by: event.by, delay: cursor.land() })
        break
      case "play": {
        for (const card of event.cards) entrances.set(card.id, { by: event.by, delay: cursor.land() })
        const beaten = before.get(event) ?? []
        const taken = event.picked === null ? undefined : beaten.find((card) => card.type === event.picked)
        const leave = cursor.land(cursor.at + P.leave)
        for (const card of beaten) departures.push({ face: card, to: card === taken ? event.by : "discard", delay: leave })
        break
      }
      case "cleared":
        for (const card of before.get(event) ?? []) departures.push({ face: card, to: "discard", delay: cursor.land() })
        break
      default:
        break
    }
  })
  return { ...pace, entrances, departures, dealt }
}
