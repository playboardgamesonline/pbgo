import { pendingSubmissions } from "@pbgo/engine-kit"
import { askerOf } from "./commander"
import { decidersOf } from "./decisions"
import { doneOf, verdictOf } from "./judge"
import { actorOf, nextToPlayOf, tricksPerAttempt } from "./machine"
import { leadSeatOf, pendingOf } from "./radio"
import type { State } from "./types"

/**
 * Who the game waits for, and how far it is. Worked out from the state, never stored.
 */

/** The member whose turn it is to take a task card: the commander first, then clockwise, round after round (pp. 8–9). */
export function takerOf(s: State): number {
  const taken = s.tasks.filter((task) => task.owner !== null).length
  const at = s.order.indexOf(s.commander)
  return s.order[(at + taken) % s.order.length]!
}

/** The attempt is lost and waits for the next one: the break of the clock, or its commander's deal. */
export const isLost = (s: State): boolean => verdictOf(s)?.kind === "lost"

/** The mission is completed: the game is over, won by the whole crew (p. 10). */
export const isOver = (s: State): boolean => verdictOf(s)?.kind === "won"

/**
 * The seats the step going on waits for, in no order. The commander's steps wait for the commander, once the members asked have answered, one at a time. Before a trick, the window waits for every player
 * who may still communicate and has not said "nothing more" (the one who plays the lead among them when they may), then for the lead; during a trick, for the player of the next card.
 */
function waitingSeats(s: State): number[] {
  switch (s.phase) {
    case "seat":
    case "tokens":
    case "silence":
      return [s.commander]
    case "decision":
    case "distribution":
    case "question": {
      const member = askerOf(s)
      return [member === undefined ? s.commander : actorOf(s, member)]
    }
    case "take":
      return [actorOf(s, takerOf(s))]
    case "handover":
    case "distress":
    case "roles":
      return decidersOf(s)
    case "give":
      return pendingSubmissions(s.gifts, s.seats).map((playerId) => s.seats.indexOf(playerId))
    case "tricks": {
      if (s.trick.length === 0) {
        const lead = leadSeatOf(s)
        const pending = pendingOf(s)
        return pending.some((seat) => seat !== lead) ? pending : [lead]
      }
      const next = nextToPlayOf(s)
      return next === undefined ? [] : [actorOf(s, next)]
    }
  }
}

/**
 * Who the game waits for, in seat order: the commander on the commander's steps and on JARVIS's turns (an answer included), the player whose turn it is; between two attempts the commander of the lost one
 * when there is no clock, nobody while the clock runs; nobody once the mission is completed. Public: it names nobody from a hidden fact.
 */
export function waitingFor(s: State): string[] {
  const outcome = verdictOf(s)
  if (outcome?.kind === "won") return []
  if (outcome?.kind === "lost") return s.break ? [] : [s.seats[s.commander]!]
  return [...new Set(waitingSeats(s))].sort((a, b) => a - b).map((seat) => s.seats[seat]!)
}

/**
 * How far the game has come, from 0 to 100: the share of the tasks fulfilled in the attempt going on, or of its tricks played in a mission with no task card. A lost attempt starts again from 0; the
 * platform shows 99 until the end (`progressOf`).
 */
export function progress(s: State): number {
  if (isOver(s)) return 100
  if (s.tasks.length > 0) {
    const done = doneOf(s).filter(Boolean).length
    return Math.floor((100 * done) / s.tasks.length)
  }
  return Math.floor((100 * s.tricks.length) / tricksPerAttempt(s))
}
