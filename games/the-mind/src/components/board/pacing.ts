import type { GameEvent } from "@the-mind/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/** The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next begins. There are no turns, so a card played holds nobody up */
export const PACE_SETTINGS = {
  ready: 0,
  focused: 0,
  played: 0.3,
  mistake: 0.25,
  shown: 0.2,
  handsUp: 0.8,
  stopped: 0,
  starAsked: 0,
  starRefused: 0,
  star: 0,
  levelCleared: 0.5,
  level: 0.2,
  ended: 0.4,
  landing: PACE.landing,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  ready: ["somebody is ready (s)", 0, 2, 0.05],
  focused: ["everybody is ready (s)", 0, 2, 0.05],
  played: ["a card is played (s)", 0, 2, 0.05],
  mistake: ["a card came too soon (s)", 0, 2, 0.05],
  shown: ["from one card set aside to the next (s)", 0, 1, 0.05],
  handsUp: ["every hand is up before a star is thrown (s)", 0, 2, 0.05],
  stopped: ["the table stops (s)", 0, 2, 0.05],
  starAsked: ["a star is asked for (s)", 0, 2, 0.05],
  starRefused: ["a star is refused (s)", 0, 2, 0.05],
  star: ["a star is thrown (s)", 0, 2, 0.05],
  levelCleared: ["a level is cleared (s)", 0, 3, 0.05],
  level: ["the next level is dealt (s)", 0, 3, 0.05],
  ended: ["the end (s)", 0, 3, 0.05],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

export type Timeline = Pace & {
  /** Who each card of the last move comes from, and when it sets out of their hand */
  laid: Map<number, { by: string; delay: number }>
  /** What the move takes from the lives and the stars of the table, or adds to them: seen once the cards have landed */
  lives: number
  stars: number
  /** Who raised their hand for the star that was thrown: every hand is seen up before the cards go */
  voters: string[]
}

/** When each thing of the last move happens, from the lines of the log. With `instant` (less motion) nothing waits */
export function timelineOf(lines: readonly LogLine<GameEvent>[], instant = false): Timeline {
  const laid: Timeline["laid"] = new Map()
  const voters: string[] = []
  let [lives, stars] = [0, 0]
  const pace = paceOf(lines, { beat: (event: GameEvent) => PACE_SETTINGS[event.type], landing: PACE_SETTINGS.landing, instant }, (event, cursor) => {
    if (event.type === "mistake") lives -= 1
    else if (event.type === "star") {
      stars -= 1
      voters.push(...event.voters)
    }
    if (event.type === "levelCleared" && event.reward === "life") lives += 1
    else if (event.type === "levelCleared" && event.reward === "star") stars += 1
    if (event.type === "played") laid.set(event.card, { by: event.playerId, delay: cursor.land() })
    else if (event.type === "mistake" || event.type === "star") event.shown.forEach(({ playerId, card }, i) => laid.set(card, { by: playerId, delay: cursor.land(cursor.at + (event.type === "star" ? PACE_SETTINGS.handsUp : 0) + i * PACE_SETTINGS.shown) }))
  })
  return { ...pace, laid, lives, stars, voters }
}
