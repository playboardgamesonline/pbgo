import type { GameEvent } from "@yams/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. The dice take as long as they need to roll and settle, a box written is quick. The Pace folder of the debug
 * panel edits these (`scene.tsx` binds them with `useSettings`); nothing here moves anything, it only says when (`docs/engine/02-components/33-pace.md`).
 */
export const PACE_SETTINGS = {
  /** The dice are rolled: they tumble and settle */
  rolled: 1.6,
  /** A box is written */
  scored: 0.5,
  /** The upper part reached 63: the announcement says it */
  upperBonus: 1,
  /** A new round */
  newRound: 0.2,
  /** How long a die needs to land once it has set out */
  landing: 1.2,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  rolled: ["dice rolled (s)", 0, 4, 0.05],
  scored: ["box written (s)", 0, 3, 0.05],
  upperBonus: ["bonus reached (s)", 0, 3, 0.05],
  newRound: ["new round (s)", 0, 2, 0.05],
  landing: ["a die lands in (s)", 0.2, 3, 0.05],
}

export type Timeline = Pace & {
  /** The dice the last roll of the log kept (the others were thrown), null before any roll */
  kept: number[] | null
}

/** When each thing of the last move happens, from the lines of the log (`useGameLog`), and which dice the last roll kept. With `instant` (less motion) nothing waits */
export function timelineOf(lines: readonly LogLine<GameEvent>[], instant = false): Timeline {
  const P = PACE_SETTINGS
  let kept: number[] | null = null
  for (const { event } of lines) if (event.type === "rolled") kept = event.kept
  const pace = paceOf(lines, { beat: (event: GameEvent) => P[event.type], landing: P.landing, instant }, (event, cursor) => {
    if (event.type === "rolled") cursor.land()
  })
  return { ...pace, kept }
}
