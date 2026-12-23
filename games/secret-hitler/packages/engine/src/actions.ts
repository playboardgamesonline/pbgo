import { EngineError, submit, allSubmitted } from "@pbgo/engine-kit"
import { type Ctx, close, eligibleChancellors, isAlive, isOver, open, powerTargets, seatIn, termLimited, vetoUnlocked, waitingFor } from "./machine"
import { answerVeto, askVeto, chancellorEnacts, endPeek, execute, investigate, nominate, presidentDiscards, resolveVote, specialElection } from "./round"
import { type Action, CLIENT_ACTIONS, type Phase, type SecretHitlerStep, type State } from "./types"

/**
 * What a player does. Every action checks what it is given before it changes anything and throws an `EngineError` (the codes are `SECRET_HITLER_ERROR_CODES`): `step` works on a copy, so a refusal
 * leaves the state as it was.
 */

/** The actions each phase takes. */
const TAKES: Record<Exclude<Phase, "over">, readonly Action["type"][]> = {
  nominate: ["nominate"],
  vote: ["vote"],
  president: ["discard"],
  chancellor: ["enact", "veto"],
  veto: ["answerVeto"],
  investigate: ["investigate"],
  specialElection: ["specialElection"],
  peek: ["endPeek"],
  execution: ["execute"],
}

/** The seat a player names as a target: a player at the table, else `INVALID_TARGET`. */
function targetSeat(s: State, input: unknown): number {
  const seat = typeof input === "string" ? seatIn(s, input) : -1
  if (seat < 0) throw new EngineError("INVALID_TARGET", "Choose a player at the table")
  return seat
}

/** A yes or a no: anything else is `INVALID_CHOICE`. */
function yesOrNo(input: unknown): boolean {
  if (typeof input !== "boolean") throw new EngineError("INVALID_CHOICE", "Answer yes or no")
  return input
}

/** A Policy the player holds, else `UNKNOWN_CARD`. */
function heldPolicy(s: State, input: unknown): number {
  if (typeof input !== "number" || !s.hand.includes(input)) throw new EngineError("UNKNOWN_CARD", "You do not hold that Policy")
  return input
}

/** The Presidential Candidate names a Chancellor Candidate: another living player who is not term-limited (pp. 3-5). */
function doNominate(ctx: Ctx, raw: Record<string, unknown>): void {
  const { s } = ctx
  const seat = targetSeat(s, raw.chancellor)
  if (seat === s.president || !isAlive(s, seat)) throw new EngineError("INVALID_TARGET", "Nominate another living player")
  if (termLimited(s).includes(seat)) throw new EngineError("TERM_LIMITED", "That player is term-limited")
  if (!eligibleChancellors(s).includes(seat)) throw new RangeError(`Seat ${seat} passed every check and is not eligible`)
  nominate(ctx, seat)
}

/** A living player votes; the last vote resolves the election in the same step (p. 4). A vote is final. */
function doVote(ctx: Ctx, by: string, raw: Record<string, unknown>): void {
  const { s } = ctx
  const ja = yesOrNo(raw.ja)
  s.votes = submit(s.votes, by, ja)
  if (allSubmitted(s.votes)) resolveVote(ctx)
}

/** The President uses the power the Policy granted, on another living player (p. 5). */
function doPower(ctx: Ctx, power: "investigate" | "specialElection" | "execution", raw: Record<string, unknown>): void {
  const { s } = ctx
  const seat = targetSeat(s, raw.target)
  if (power === "investigate" && s.investigations.some((one) => one.target === seat)) throw new EngineError("ALREADY_INVESTIGATED", "That player was investigated already")
  if (!powerTargets(s, power).includes(seat)) throw new EngineError("INVALID_TARGET", "Choose another living player")
  if (power === "investigate") return investigate(ctx, seat)
  if (power === "specialElection") return specialElection(ctx, seat)
  return execute(ctx, seat)
}

function isActionType(type: string): type is Action["type"] {
  return (CLIENT_ACTIONS as readonly string[]).includes(type)
}

/**
 * Checks, in this order: the game is not over; the action is well formed and its player sits at the table; the round takes that action now; the game waits for that player; then the action's own
 * rules.
 */
export function perform(ctx: Ctx, input: unknown): void {
  const { s } = ctx
  if (isOver(s) || s.phase === "over") throw new EngineError("GAME_OVER", "The game is over")
  if (typeof input !== "object" || input === null) throw new EngineError("INVALID_ACTION", "Not an action")
  const raw = input as Record<string, unknown>
  const { playerId: by, type } = raw
  if (typeof by !== "string" || typeof type !== "string" || !isActionType(type)) throw new EngineError("INVALID_ACTION", "Not an action")
  if (seatIn(s, by) < 0) throw new EngineError("UNKNOWN_PLAYER", "You are not at the table")
  if (!TAKES[s.phase].includes(type)) throw new EngineError("INVALID_PHASE", "The round does not take that now")
  if (s.phase === "vote" && isAlive(s, seatIn(s, by)) && s.votes[by] !== undefined && s.votes[by] !== null) throw new EngineError("ALREADY_VOTED", "You have voted")
  if (!waitingFor(s).includes(by)) throw new EngineError("NOT_YOUR_TURN", "The game does not wait for you")
  switch (type) {
    case "nominate":
      return doNominate(ctx, raw)
    case "vote":
      return doVote(ctx, by, raw)
    case "discard":
      return presidentDiscards(ctx, heldPolicy(s, raw.policy))
    case "enact":
      return chancellorEnacts(ctx, heldPolicy(s, raw.policy))
    case "veto":
      if (!vetoUnlocked(s)) throw new EngineError("VETO_LOCKED", "The veto is unlocked by the fifth Fascist Policy")
      if (s.vetoRefused) throw new EngineError("VETO_REFUSED", "The President refused the veto: enact a Policy")
      return askVeto(ctx)
    case "answerVeto":
      return answerVeto(ctx, yesOrNo(raw.agree))
    case "investigate":
    case "specialElection":
      return doPower(ctx, type, raw)
    case "execute":
      return doPower(ctx, "execution", raw)
    case "endPeek":
      return endPeek(ctx)
  }
}

/** Plays one action on `state`. Gives the new state and what happened. `state` is never touched. Throws an `EngineError` when the action is refused. */
export function step(state: State, action: Action): SecretHitlerStep {
  const ctx = open(state)
  perform(ctx, action)
  return close(ctx)
}
