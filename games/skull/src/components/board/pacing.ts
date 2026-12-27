import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"
import type { GameEvent } from "@skull/engine"

/** The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next begins. A disc turned over is looked at before the next: the whole game is there */
export const PACE_SETTINGS = {
  round: 1,
  placed: 0.7,
  bid: PACE.quiet,
  passed: PACE.quiet,
  challenge: 0.6,
  flipped: 1.1,
  won: 0.3,
  failed: 0.3,
  lost: PACE.quiet,
  out: PACE.quiet,
  starter: PACE.quiet,
  over: PACE.over,
  landing: 0.6,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  round: ["discs taken back (s)", 0, 4, 0.05],
  placed: ["disc laid (s)", 0, 3, 0.05],
  bid: ["bid (s)", 0, 2, 0.05],
  passed: ["pass (s)", 0, 2, 0.05],
  challenge: ["challenge begins (s)", 0, 3, 0.05],
  flipped: ["disc turned over (s)", 0, 4, 0.05],
  won: ["challenge won (s)", 0, 3, 0.05],
  failed: ["challenge lost (s)", 0, 3, 0.05],
  lost: ["disc lost (s)", 0, 2, 0.05],
  out: ["player out (s)", 0, 2, 0.05],
  starter: ["first player chosen (s)", 0, 2, 0.05],
  over: ["game over (s)", 0, 2, 0.05],
  landing: ["a disc lands in (s)", 0.2, 2, 0.01],
}

export type Timeline = Pace & {
  /** The players who laid a disc with the last move: it flies there from their hand */
  placed: ReadonlySet<string>
  /** The last move began a round: every hand comes back from its mat */
  dealt: boolean
}

/** When each thing of the last move happens, from the lines of the log. With `instant` (less motion) nothing waits */
export function timelineOf(lines: readonly LogLine<GameEvent>[], instant = false): Timeline {
  const placed = new Set<string>()
  let dealt = false
  const pace = paceOf(lines, { beat: (event: GameEvent) => PACE_SETTINGS[event.type], landing: PACE_SETTINGS.landing, instant }, (event, cursor) => {
    if (event.type === "placed") placed.add(event.playerId)
    if (event.type === "round") dealt = true
    if (event.type === "placed" || event.type === "flipped" || event.type === "round") cursor.land()
  })
  return { ...pace, placed, dealt }
}
