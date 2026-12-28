import type { CardId, GameEvent } from "@schadenfreude/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. Who takes a trick is not who played the highest card, so a trick stays whole in the middle long enough
 * to be read; then its winner takes what is theirs, and the cards that cancel each other leave last. The Pace folder of the debug panel edits these; nothing here moves anything, it only says when.
 */
export const PACE_SETTINGS = {
  /** A round dealt: the cards come in to every hand */
  deal: 1.4,
  /** A card played: it flies from the hand to the trick */
  play: PACE.card,
  /** A trick is whole: it stays in the middle this long, its winner's card lit */
  read: 1.6,
  /** The cards of the trick go to their winner, the others to the pile */
  gather: PACE.tidy,
  /** Two cards of one value lie together this long, dark, before they leave */
  cancel: 1.1,
  /** The points of a round come onto the plates, and the markers walk along the score track (`TRACK_SETTINGS.maxSeconds` of the kit at the most) */
  scored: PACE.roundEnd + 0.8,
  /** The last beat before the end screen */
  over: PACE.over,
  /** How long a card needs to land once it has set out */
  landing: 0.6,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  deal: ["round dealt (s)", 0, 4, 0.05],
  play: ["card played (s)", 0, 3, 0.05],
  read: ["trick read (s)", 0, 4, 0.05],
  gather: ["trick gathered (s)", 0, 2, 0.05],
  cancel: ["pair cancelled (s)", 0, 3, 0.05],
  scored: ["round scored (s)", 0, 4, 0.05],
  over: ["game over (s)", 0, 3, 0.05],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

/** A card that came into the trick with the last move: who played it, and when it sets out of their hand */
export type Arrival = { by: string; delay: number }

/** A trick taken with the last move: when its cards set out, and when the ones that cancel each other leave (the same moment when none does) */
export type Taking = { gatherAt: number; leaveAt: number }

export type Timeline = Pace & {
  entrances: Map<CardId, Arrival>
  taking: Taking | null
  /** When the points of the round are counted: the markers set out and the plates change. Null when the move ended no round */
  scoredAt: number | null
  /** The last move dealt a round: the cards of the hands come in from where they are dealt */
  dealt: boolean
}

/** Where the trick that was just taken is: whole in the middle (`read`), its cards at their winner's with the pairs still there (`taken`), or put away (`done`), which is what the view says */
export type Stage = "read" | "taken" | "done"

/** The stage of a taking, `elapsed` seconds into the move */
export const stageAt = (taking: Taking | null, elapsed: number): Stage => (!taking || elapsed >= taking.leaveAt ? "done" : elapsed >= taking.gatherAt ? "taken" : "read")

/** When each thing of the last move happens, from the lines of the log (`useGameLog`). With `instant` (less motion) nothing waits */
export function timelineOf(lines: readonly LogLine<GameEvent>[], instant = false): Timeline {
  const P = PACE_SETTINGS
  const entrances = new Map<CardId, Arrival>()
  let taking: Taking | null = null
  let scoredAt: number | null = null
  let dealt = false
  const beat = (event: GameEvent) => (event.type === "trick" ? P.read + P.gather : P[event.type])
  const pace = paceOf(lines, { beat, landing: P.landing, instant }, (event, cursor) => {
    switch (event.type) {
      case "deal":
        dealt = true
        cursor.land()
        break
      case "play":
        entrances.set(event.card, { by: event.playerId, delay: cursor.land() })
        break
      case "trick": {
        const gatherAt = cursor.at + P.read
        const leaveAt = gatherAt + (event.cancelled.length > 0 ? P.gather + P.cancel : 0)
        taking = { gatherAt, leaveAt }
        if (leaveAt > gatherAt) cursor.hold(P.cancel + P.gather)
        break
      }
      case "scored":
        scoredAt = cursor.at
        break
    }
  })
  return { ...pace, entrances, taking, scoredAt, dealt }
}
