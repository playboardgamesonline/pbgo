import { describe, expect, it } from "vitest"
import { type BreakTimerHolder, NEXT_ROUND, ROUND_BREAK_SECONDS } from "./break"
import { SYSTEM_PLAYER, systemAction } from "./deadline"
import { type FlowRules, defineFlow, refusal, seatAtTable } from "./flow"
import { type RngPosition, createSaveableRng } from "./rng"
import { noteEvent, openStep, type StepContext } from "./step"
import { deepFreeze } from "./testing"

/** A tiny game: in turn, each player adds 1 to 3 to the count, a count of 6 ends the round, and two rounds end the game. A roll draws from the stream. */
type State = BreakTimerHolder & { rng: RngPosition; seats: string[]; turn: number; count: number; round: number; between: boolean }
type Action = { type: "add"; playerId: string; amount: number; at?: number } | { type: "roll"; playerId: string; at?: number } | { type: "nextRound" | "hurry"; playerId: string; at?: number }
type Event = { type: "added"; amount: number } | { type: "round"; round: number }
type Ctx = StepContext<State, Event>

const add = (ctx: Ctx, amount: unknown) => {
  const { s } = ctx
  if (s.between) throw refusal("add")
  if (typeof amount !== "number" || amount < 1 || amount > 3) throw new RangeError("not reached by the tests of a refusal")
  s.count += amount
  s.turn = (s.turn + 1) % s.seats.length
  noteEvent(ctx, { type: "added", amount })
  if (s.count >= 6) s.between = true
}

const next = (ctx: Ctx) => {
  const { s } = ctx
  Object.assign(s, { between: false, count: 0, round: s.round + 1 })
  delete s.break
  noteEvent(ctx, { type: "round", round: s.round })
}

const RULES: FlowRules<State, Action, Event, Ctx> = {
  open: (state) => openStep<State, Event>(state),
  clientActions: ["add", "roll"],
  isOver: (s) => s.round === 2 && s.between,
  waitingFor: (s) => (s.between ? [] : [s.seats[s.turn]!]),
  perform: (ctx, action) => add(ctx, action.type === "roll" ? 1 + Math.floor(ctx.rng() * 3) : action.amount),
  autoPlay: (ctx) => add(ctx, 1),
  rounds: { between: (s) => (s.between ? s : null), next, countSeconds: 4 },
  clockActions: { hurry: (ctx) => add(ctx, 3) },
}
const FLOW = defineFlow(RULES)

const start = (given: Partial<State> = {}): State => deepFreeze({ rng: createSaveableRng(1).save(), seats: ["ana", "bob"], turn: 0, count: 0, round: 1, between: false, ...given })
const code = (run: () => unknown) => {
  try {
    run()
  } catch (error) {
    return (error as { code?: string }).code ?? String(error)
  }
  return "accepted"
}
const T0 = 1_700_000_000_000

describe("defineFlow: an action that comes in", () => {
  it("is played on a copy, and says what happened", () => {
    const state = start()
    const played = FLOW.step(state, { type: "add", playerId: "ana", amount: 2 })
    expect(played.state).toMatchObject({ count: 2, turn: 1 })
    expect(played.events).toEqual([{ event: { type: "added", amount: 2 } }])
    expect(state.count).toBe(0)
    expect(FLOW.apply(state, { type: "add", playerId: "ana", amount: 2 })).toEqual(played.state)
  })

  it("saves the stream it drew from, so that two draws differ", () => {
    const rolled = FLOW.apply(start(), { type: "roll", playerId: "ana" })
    expect(rolled.rng).not.toEqual(start().rng)
    expect(FLOW.apply(start(), { type: "roll", playerId: "ana" })).toEqual(rolled)
  })

  it("is refused when it is not an action of the game", () => {
    for (const input of [null, undefined, 4, "add", [], {}, { type: "add" }, { type: "add", playerId: 3 }, { type: "fold", playerId: "ana" }, { type: ["add"], playerId: "ana" }, { type: "toString", playerId: "ana" }]) {
      expect(code(() => FLOW.step(start(), input as unknown as Action))).toBe("INVALID_ACTION")
    }
  })

  it("is refused from a player the game does not wait for, unless the game says who may act", () => {
    expect(code(() => FLOW.step(start(), { type: "add", playerId: "bob", amount: 1 }))).toBe("NOT_YOUR_TURN")
    const open = defineFlow<State, Action, Event, Ctx>({ ...RULES, admit: (s, { playerId }) => void seatAtTable(s.seats, playerId) })
    expect(open.apply(start(), { type: "add", playerId: "bob", amount: 1 }).count).toBe(1)
    expect(code(() => open.step(start(), { type: "add", playerId: "zoe", amount: 1 }))).toBe("UNKNOWN_PLAYER")
  })

  it("is refused once the game is over, whatever it is", () => {
    const over = start({ round: 2, between: true })
    for (const action of [{ type: "add", playerId: "ana", amount: 1 }, null, systemAction(NEXT_ROUND, T0)]) expect(code(() => FLOW.step(over, action as Action))).toBe("GAME_OVER")
  })
})

describe("defineFlow: an absent player", () => {
  it("is played for, with the same step", () => {
    expect(FLOW.autoPlayStep(start(), "ana").events).toEqual([{ event: { type: "added", amount: 1 } }])
    expect(FLOW.autoPlayFor(start(), "ana")).toEqual(FLOW.autoPlayStep(start(), "ana").state)
  })

  it("is not played for when the game does not wait for them", () => {
    expect(code(() => FLOW.autoPlayStep(start(), "bob"))).toBe("NOT_WAITING")
    expect(code(() => FLOW.autoPlayFor(start({ between: true }), "ana"))).toBe("NOT_WAITING")
  })
})

describe("defineFlow: the clock", () => {
  const ends = T0 + (4 + ROUND_BREAK_SECONDS) * 1000

  it("starts the break when a round ends, by a player or for an absent one, and ends it with the next round", () => {
    const last = start({ count: 5 })
    for (const between of [FLOW.apply(last, { type: "add", playerId: "ana", amount: 1, at: T0 }), FLOW.autoPlayFor(last, "ana", T0)]) {
      expect(between.break).toEqual({ endsAt: ends, seconds: 4 + ROUND_BREAK_SECONDS })
      const deadline = FLOW.nextDeadline(between)!
      expect(deadline).toEqual({ at: ends, action: { type: NEXT_ROUND, playerId: SYSTEM_PLAYER, at: ends } })
      expect(FLOW.apply(between, deadline.action)).toMatchObject({ round: 2, count: 0, between: false })
    }
  })

  it("lets a game work out its count from the state, and say its own time to read", () => {
    const own = defineFlow<State, Action, Event, Ctx>({ ...RULES, rounds: { ...RULES.rounds!, countSeconds: (s) => s.round + 2, readSeconds: 0 } })
    expect(own.apply(start({ count: 5 }), { type: "add", playerId: "ana", amount: 1, at: T0 }).break).toEqual({ endsAt: T0 + 3000, seconds: 3 })
  })

  it("has no deadline while a round goes on, nor once the game is over", () => {
    expect(FLOW.nextDeadline(start())).toBeNull()
    const over = FLOW.apply(start({ round: 2, count: 5 }), { type: "add", playerId: "ana", amount: 1, at: T0 })
    expect(over.break).toBeUndefined()
    expect(FLOW.nextDeadline(over)).toBeNull()
  })

  it("does what the game says when nobody told the time", () => {
    const last = start({ count: 5 })
    expect(FLOW.apply(last, { type: "add", playerId: "ana", amount: 1 })).toMatchObject({ between: true, round: 1 })
    const atOnce = defineFlow<State, Action, Event, Ctx>({ ...RULES, rounds: { ...RULES.rounds!, withoutClock: next } })
    expect(atOnce.apply(last, { type: "add", playerId: "ana", amount: 1 })).toMatchObject({ between: false, round: 2 })
  })

  it("refuses a next round while a round goes on, and to a player who asks for it", () => {
    expect(code(() => FLOW.step(start(), systemAction(NEXT_ROUND, T0) as Action))).toBe("INVALID_PHASE")
    expect(code(() => FLOW.step(start({ between: true }), { type: NEXT_ROUND, playerId: "ana", at: T0 }))).toBe("INVALID_ACTION")
  })

  it("plays the other actions of the clock, which no player can send", () => {
    expect(FLOW.apply(start(), systemAction("hurry", T0) as Action).count).toBe(3)
    expect(code(() => FLOW.step(start(), { type: "hurry", playerId: "ana" }))).toBe("INVALID_ACTION")
    expect(code(() => FLOW.step(start(), systemAction("toString", T0) as unknown as Action))).toBe("INVALID_ACTION")
    expect(code(() => FLOW.step(start(), { type: "add", playerId: SYSTEM_PLAYER, amount: 1 }))).toBe("NOT_YOUR_TURN")
  })
})
