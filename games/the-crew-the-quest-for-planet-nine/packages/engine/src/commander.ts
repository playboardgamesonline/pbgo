import { EngineError, noteEvent } from "@pbgo/engine-kit"
import { advance, turnUp } from "./attempt"
import { expectCommander, expectPhase, wholeNumber } from "./checks"
import { type Ctx, actorOf, membersOf, missionOfState, roundFrom } from "./machine"
import type { State } from "./types"

/**
 * The commander's steps of the opening (p. 11 gives the commander the special rules of the missions): the tokens moved in missions 23 and 40, the commander's decision (pp. 17–18), the commander's
 * distribution (p. 18), the pick of missions 5, 33 and 41 and mission 11's naming. Before a pick, every member but the commander answers in turn, clockwise from the commander's left, the commander
 * answering for JARVIS (reading 3 of the plan); the answers are public and bind nobody.
 */

/** The members the commander asks, in the order they answer: clockwise from the commander's left (reading 3). */
export const askedOf = (s: State): number[] => roundFrom(s, s.commander).filter((member) => member !== s.commander)

/** The member whose answer the step waits for; `undefined` once every member asked has answered, and at a step with no answers. */
export function askerOf(s: State): number | undefined {
  if (s.phase !== "decision" && s.phase !== "distribution" && s.phase !== "question") return undefined
  return askedOf(s).find((member) => s.answers[member] === null)
}

/** The task card the commander's distribution is giving out: the first one nobody holds, in the order they were laid (reading 9). */
export const dealtTaskOf = (s: State): number => s.tasks.findIndex((task) => task.owner === null)

/**
 * Whether the commander's distribution may still end even once `member` gets one more task (p. 18, open point "an even distribution"): every member ends with as many tasks as the others or one fewer, so
 * nobody may go past the larger share, and no more members may reach it than the tasks left over by an equal share allow.
 */
export function evenAfter(s: State, member: number): boolean {
  const counts = membersOf(s).map((one) => s.tasks.filter((task) => task.owner === one).length)
  counts[member] = counts[member]! + 1
  const larger = Math.ceil(s.tasks.length / counts.length)
  const over = s.tasks.length % counts.length
  if (counts.some((count) => count > larger)) return false
  return over === 0 || counts.filter((count) => count === larger).length <= over
}

/**
 * The members the commander may pick now, clockwise from the commander's left: another member for the decision (p. 17) and in missions 5, 33 and 41 (open point "missions 5, 33 and 41"), any member,
 * the commander and JARVIS included, for mission 11 (open point "mission 11") and for the distribution, as long as it can still end even (p. 18).
 */
export function pickableOf(s: State): number[] {
  switch (s.phase) {
    case "decision":
    case "question":
      return askedOf(s)
    case "distribution":
      return roundFrom(s, s.commander).filter((member) => evenAfter(s, member))
    case "silence":
      return roundFrom(s, s.commander)
    default:
      return []
  }
}

/**
 * In missions 23 and 40 (open point "missions 23 and 40"), once, before the first task is taken: the commander swaps the tokens of the task cards `from` and `to` (23), or shifts the token of `from` onto
 * `to`, which has none (40).
 */
export function moveToken(ctx: Ctx, seat: number, from: unknown, to: unknown): void {
  const { s } = ctx
  expectPhase(s, "tokens")
  expectCommander(s, seat)
  const move = missionOfState(s).tokenMove!
  const one = wholeNumber(from, "A task")
  const other = wholeNumber(to, "A task")
  const source = s.tasks[one]
  const target = s.tasks[other]
  if (!source || !target || one === other || source.token === null) throw new EngineError("INVALID_CHOICE", "Move the token of a task card onto another task card")
  if (move === "swap" && target.token === null) throw new EngineError("INVALID_CHOICE", "Swap the tokens of two task cards that have one")
  if (move === "shift" && target.token !== null) throw new EngineError("INVALID_CHOICE", "Shift a token onto a task card that has none")
  ;[source.token, target.token] = [target.token, source.token]
  noteEvent(ctx, { kind: "tokens", move, from: one, to: other })
  advance(ctx)
}

/** The commander keeps the tokens as they were laid. */
export function keepTokens(ctx: Ctx, seat: number): void {
  expectCommander(ctx.s, seat)
  noteEvent(ctx, { kind: "tokens", move: "keep" })
  advance(ctx)
}

/** The member asked answers the commander, yes or no (well or ill in mission 5); the commander answers for JARVIS (open point "a crew member in the special rules"). */
export function answer(ctx: Ctx, seat: number, yes: unknown): void {
  const { s } = ctx
  expectPhase(s, "decision", "distribution", "question")
  const member = askerOf(s)
  if (member === undefined) throw new EngineError("INVALID_PHASE", "Every member has answered: the commander picks")
  if (actorOf(s, member) !== seat) throw new EngineError("NOT_YOUR_TURN", "Another member answers now")
  if (typeof yes !== "boolean") throw new EngineError("INVALID_ACTION", "An answer is yes or no")
  s.answers[member] = yes
  noteEvent(ctx, { kind: "answer", member, yes })
}

/**
 * The commander picks a member, once every member asked has answered: who takes every task of the decision, turned up (pp. 17–18); who gets the task card turned up in the distribution, the next one being
 * turned up then (p. 18, reading 9); the member of missions 5, 33 and 41; mission 11's member with no radio.
 */
export function pick(ctx: Ctx, seat: number, value: unknown): void {
  const { s } = ctx
  expectPhase(s, "decision", "distribution", "question", "silence")
  if (askerOf(s) !== undefined) throw new EngineError("INVALID_PHASE", "The crew answers the commander first")
  expectCommander(s, seat)
  const member = wholeNumber(value, "A member")
  if (!membersOf(s).includes(member)) throw new EngineError("INVALID_CHOICE", "That is not a member of the crew")
  if (!pickableOf(s).includes(member)) {
    if (s.phase === "distribution") throw new EngineError("UNEVEN_DISTRIBUTION", "Nobody may end with two tasks more than another member")
    throw new EngineError("INVALID_TARGET", "The commander picks another member")
  }
  switch (s.phase) {
    case "decision":
      for (const task of s.tasks) task.owner = member
      noteEvent(ctx, { kind: "assign", member, tasks: s.tasks.map((_, at) => at), cards: s.tasks.map((task) => task.card) })
      return advance(ctx)
    case "distribution": {
      const at = dealtTaskOf(s)
      s.tasks[at]!.owner = member
      s.answers = membersOf(s).map(() => null)
      noteEvent(ctx, { kind: "assign", member, tasks: [at], cards: [s.tasks[at]!.card] })
      return s.tasks.some((task) => task.owner === null) ? turnUp(ctx) : advance(ctx)
    }
    case "question":
      s.named = [member]
      noteEvent(ctx, { kind: "named", member, for: missionOfState(s).named! })
      return advance(ctx)
    default:
      s.named = [member]
      noteEvent(ctx, { kind: "named", member, for: "silence" })
      return advance(ctx)
  }
}
