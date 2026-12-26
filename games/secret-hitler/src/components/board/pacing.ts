import type { SecretHitlerEvent } from "@secret-hitler/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. The ballots are turned over together and stay to be read, a Policy flies from
 * the government (or the top of the deck, in chaos) to its track, the Policies drawn come out of the Draw pile. The Pace folder of the debug panel edits these; nothing here moves anything, it only
 * says when (`docs/engine/02-components/33-pace.md`).
 */
export const PACE_SETTINGS = {
  /** The ballots of an election turned over together, held to be read */
  election: PACE.read,
  /** Three Policies drawn by the President */
  drew: PACE.card,
  /** A Policy handed over or discarded */
  passed: PACE.quiet,
  /** A Policy enacted: it flies to its track */
  enacted: PACE.card,
  /** Chaos: the top Policy is enacted */
  chaos: PACE.read,
  /** A player executed, a Chancellor shown not to be Hitler */
  reveal: PACE.read,
  /** Anything else: a nomination, a vote, a power named */
  quiet: PACE.quiet,
  /** How long a card needs to land once it has set out */
  landing: PACE.landing,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  election: ["ballots turned, held (s)", 0, 5, 0.05],
  drew: ["Policies drawn (s)", 0, 3, 0.05],
  passed: ["Policy handed or discarded (s)", 0, 3, 0.05],
  enacted: ["Policy enacted (s)", 0, 3, 0.05],
  chaos: ["chaos (s)", 0, 5, 0.05],
  reveal: ["execution, not Hitler (s)", 0, 5, 0.05],
  quiet: ["anything else (s)", 0, 2, 0.05],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

/** A Policy enacted by the last move: by whom (the Chancellor; null in chaos, from the top of the deck) and when it sets out */
export type Enactment = { by: string | null; delay: number }

export type Timeline = Pace & {
  /** The Policies enacted by the last move, by id */
  enacted: Map<number, Enactment>
  /** The ballots of the last move's election are turned over this many seconds into it (null when it held none) */
  ballotsAt: number | null
  /** The last move drew three Policies: they come out of the Draw pile this many seconds into it */
  drewAt: number | null
}

function beatOf(event: SecretHitlerEvent): number {
  const P = PACE_SETTINGS
  switch (event.kind) {
    case "election":
      return P.election
    case "drew":
      return P.drew
    case "handed":
    case "discarded":
      return P.passed
    case "enacted":
      return P.enacted
    case "chaos":
      return P.chaos
    case "executed":
    case "notHitler":
    case "hitlerElected":
      return P.reveal
    default:
      return P.quiet
  }
}

/** When each thing of the last move happens, from the lines of the log (`useGameLog`). With `instant` (less motion) nothing waits */
export function timelineOf(lines: readonly LogLine<SecretHitlerEvent>[], instant = false): Timeline {
  const enacted = new Map<number, Enactment>()
  let ballotsAt: number | null = null
  let drewAt: number | null = null
  const pace = paceOf(lines, { beat: beatOf, landing: PACE_SETTINGS.landing, instant }, (event, cursor) => {
    switch (event.kind) {
      case "election":
        ballotsAt = cursor.at
        break
      case "drew":
        drewAt = cursor.land()
        break
      case "enacted":
        enacted.set(event.policy.id, { by: event.by, delay: cursor.land() })
        break
      case "chaos":
        enacted.set(event.policy.id, { by: null, delay: cursor.land() })
        break
    }
  })
  return { ...pace, enacted, ballotsAt, drewAt }
}
