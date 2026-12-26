import type { GameEvent } from "@rami/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. The Pace folder of the debug panel edits these (`scene.tsx` binds them with `useSettings`);
 * nothing here moves anything, it only says when. Every board paces its moves from the lines of the log this way, never with a clock of its own (`docs/engine/02-components/33-pace.md`).
 */
export const PACE_SETTINGS = {
  /** A round dealt: the cards come in to every hand */
  newRound: 1.2,
  /** A card drawn: it goes from a pile to a hand */
  drew: PACE.card,
  /** Melds laid: their cards fly from the hand to the table */
  melded: 0.8,
  /** A card laid off on a meld */
  laidOff: PACE.card,
  /** A card discarded: it flies from the hand to the discard pile */
  discarded: PACE.card,
  /** The discard pile becomes the stock */
  reshuffled: 0.6,
  /** A player goes out */
  wentOut: 0.6,
  /** The stock runs out a second time */
  stockOut: 0.6,
  /** A round is scored: the points go under the names */
  roundScored: 0.6,
  /** How long a card needs to land once it has set out */
  landing: 0.6,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  newRound: ["round dealt (s)", 0, 4, 0.05],
  drew: ["card drawn (s)", 0, 3, 0.05],
  melded: ["melds laid (s)", 0, 3, 0.05],
  laidOff: ["card laid off (s)", 0, 3, 0.05],
  discarded: ["card discarded (s)", 0, 3, 0.05],
  reshuffled: ["new stock (s)", 0, 3, 0.05],
  wentOut: ["player out (s)", 0, 3, 0.05],
  stockOut: ["stock run out (s)", 0, 3, 0.05],
  roundScored: ["round scored (s)", 0, 3, 0.05],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

/** A card that came onto the table with the last move: who it came from, and when it sets out of their hand */
export type Arrival = { by: string; delay: number }

export type Timeline = Pace & {
  /** Where each card that came onto the table (the discard pile, a meld) with the last move comes from, and when, by card id */
  entrances: Map<string, Arrival>
  /** The melds laid with the last move, by their place on the table: their cards come from the hand of who laid them */
  laid: Map<number, Arrival>
  /** The last move dealt a round: the cards of the hands come in from where they are dealt */
  dealt: boolean
}

/** When each thing of the last move happens, from the lines of the log (`useGameLog`): the cards fly from the hands to the table one after the other. With `instant` (less motion) nothing waits. */
export function timelineOf(lines: readonly LogLine<GameEvent>[], instant = false): Timeline {
  const entrances = new Map<string, Arrival>()
  let dealt = false
  const P = PACE_SETTINGS
  const laid = new Map<number, Arrival>()
  const pace = paceOf(lines, { beat: (event: GameEvent) => P[event.type], landing: P.landing, instant }, (event, cursor) => {
    switch (event.type) {
      case "newRound":
        dealt = true
        cursor.land()
        break
      case "discarded":
      case "laidOff":
        entrances.set(event.card.id, { by: event.playerId, delay: cursor.land() })
        break
      case "melded": {
        const delay = cursor.land()
        for (const index of event.melds) laid.set(index, { by: event.playerId, delay })
        break
      }
      case "drew":
        cursor.land()
        break
    }
  })
  return { ...pace, entrances, laid, dealt }
}
