import type { GameEvent } from "@the-game/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/** The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next begins */
export const PACE_SETTINGS = {
  began: 0,
  played: 0.35,
  drew: 0.3,
  deckEmpty: 0,
  signalled: 0,
  stuck: 0.6,
  ended: 0.4,
  landing: PACE.landing,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  began: ["the first turn (s)", 0, 2, 0.05],
  played: ["a card is laid (s)", 0, 2, 0.05],
  drew: ["cards are drawn (s)", 0, 2, 0.05],
  deckEmpty: ["the draw pile is empty (s)", 0, 2, 0.05],
  signalled: ["a pile is marked (s)", 0, 2, 0.05],
  stuck: ["nothing fits any more (s)", 0, 3, 0.05],
  ended: ["the end (s)", 0, 3, 0.05],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

export type Timeline = Pace & {
  /** Who laid each card of the last move, and when it sets out of their hand */
  laid: Map<number, { by: string; delay: number }>
  /** The pile that went ten back with the last move, and when its card has landed */
  jump: { pile: number; at: number } | null
}

/** When each thing of the last move happens, from the lines of the log. With `instant` (less motion) nothing waits */
export function timelineOf(lines: readonly LogLine<GameEvent>[], instant = false): Timeline {
  const laid: Timeline["laid"] = new Map()
  let jump: Timeline["jump"] = null
  const pace = paceOf(lines, { beat: (event: GameEvent) => PACE_SETTINGS[event.type], landing: PACE_SETTINGS.landing, instant }, (event, cursor) => {
    if (event.type === "played") {
      const delay = cursor.land()
      laid.set(event.card, { by: event.playerId, delay })
      if (event.jump) jump = { pile: event.pile, at: delay + PACE_SETTINGS.landing }
    }
    if (event.type === "drew") cursor.land()
  })
  return { ...pace, laid, jump }
}
