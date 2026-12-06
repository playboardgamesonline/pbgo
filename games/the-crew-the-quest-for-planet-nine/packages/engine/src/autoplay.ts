import { EngineError, seatOf } from "@pbgo/engine-kit"
import { perform, rest } from "./actions"
import { isRocket } from "./catalogue"
import { askerOf, pickableOf } from "./commander"
import { close, keyOf, membersOf, nextToPlayOf, open, playableOf } from "./machine"
import { windowOpen } from "./radio"
import { isLost, waitingFor } from "./turns"
import type { Action, CrewStep, State } from "./types"

/**
 * Playing for a player who is away: one move, legal and always the same for the same state, with no strategy (the owner's word: no seat is played by an AI). A fallback that keeps the table moving.
 * - JARVIS seated after the commander; the tokens kept as laid; the first task card left; the answer no; the first member the commander may pick, clockwise from the commander's left; the first card the
 *   rules let them play.
 * - Nothing proposed to the crew, a proposal accepted; for mission 50's roles, which cannot be passed, the first two members of the crew.
 * - The first card of the hand that is not a rocket, in the distress signal's pass; nothing to communicate before a trick.
 * - After an attempt lost with no clock, the deal of the next one.
 */

/** The move played for `playerId`, who is away. `NOT_WAITING` when the game does not wait for them. */
export function plainAction(s: State, playerId: string): Action {
  if (!waitingFor(s).includes(playerId)) throw new EngineError("NOT_WAITING", "The game is not waiting for this player")
  if (isLost(s)) return { type: "deal", playerId }
  switch (s.phase) {
    case "seat":
      return { type: "seatJarvis", playerId, after: "commander" }
    case "tokens":
      return { type: "skip", playerId }
    case "take":
      return { type: "take", playerId, task: s.tasks.findIndex((task) => task.owner === null) }
    case "decision":
    case "distribution":
    case "question":
      if (askerOf(s) !== undefined) return { type: "answer", playerId, yes: false }
      return { type: "pick", playerId, member: pickableOf(s)[0]! }
    case "silence":
      return { type: "pick", playerId, member: pickableOf(s)[0]! }
    case "handover":
    case "distress":
      return s.proposal ? { type: "accept", playerId } : { type: "skip", playerId }
    case "roles": {
      const [first, last] = membersOf(s)
      return s.proposal ? { type: "accept", playerId } : { type: "propose", playerId, first: first!, last: last! }
    }
    case "give":
      return { type: "give", playerId, card: s.hands[seatOf(s.seats, playerId)]!.find((card) => !isRocket(keyOf(s, card)))! }
    case "tricks":
      if (windowOpen(s)) return { type: "skip", playerId }
      return { type: "play", playerId, card: playableOf(s, nextToPlayOf(s)!)[0]! }
  }
}

/** `GAME.autoPlayStep`: the state once `playerId` has been played for, and what happened. */
export function autoPlayStep(state: State, playerId: string, at?: number): CrewStep {
  const action = plainAction(state, playerId)
  const ctx = open(state)
  perform(ctx, action)
  rest(ctx, at)
  return close(ctx)
}

/** `GAME.autoPlayFor`: the state once `playerId` has been played for. */
export function autoPlayFor(state: State, playerId: string, at?: number): State {
  return autoPlayStep(state, playerId, at).state
}
