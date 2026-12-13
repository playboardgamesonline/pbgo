import { setupOf } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { JARVIS, membersOf, roundFrom } from "./machine"
import { MISSION } from "./options"
import { act, idAt, newState, players, playUntil, refusal, said, seedOf, viewOf, waiting } from "./test-utils"
import type { Action, State } from "./types"

/** Plays `action` for the player in `seat`. */
const by = (s: State, seat: number, action: Record<string, unknown>): State => act(s, { ...action, playerId: idAt(s, seat) } as Action)

/** The members the commander asks, clockwise from the commander's left (reading 3 of the plan). */
const asked = (s: State): number[] => roundFrom(s, s.commander).filter((member) => member !== s.commander)

/** Every member asked answers `yes`, one after the other, each by the player the game waits for. */
function answered(s: State, yes = false): State {
  let t = s
  while (viewOf(t, null).phase.kind === "answer") t = act(t, { type: "answer", playerId: waiting(t)[0]!, yes })
  return t
}

/** The commander's distribution gives the task card turned up to `member`, once every member asked has answered. */
const gave = (s: State, member: number): State => by(answered(s), s.commander, { type: "pick", member })

/** By member, how many task cards they hold. */
const shares = (s: State): number[] => membersOf(s).map((member) => s.tasks.filter((task) => task.owner === member).length)

/** A real game of mission `mission` at `n` players, played by plain moves to the step `phase`. */
const at = (n: number, mission: number, phase: State["phase"], seed = seedOf(1)): State => playUntil(newState(n, seed, mission), (s) => s.phase === phase)

describe("the tokens of missions 23 and 40 (open point \"missions 23 and 40\")", () => {
  it("wait for the commander once they are laid, before the first task is taken: in mission 23 two tokens swap their task cards", () => {
    const s = newState(4, seedOf(1), 23)
    expect(s.phase).toBe("tokens")
    expect(waiting(s)).toEqual([idAt(s, s.commander)])
    expect(viewOf(s, null).phase).toEqual({ kind: "tokens", move: "swap" })
    expect(s.tasks.map((task) => task.token)).toEqual(["number-1", "number-2", "number-3", "number-4", "number-5"])
    const { state, events } = said(s, { type: "moveToken", playerId: idAt(s, s.commander), from: 0, to: 4 })
    expect(events.map(({ event }) => event)).toEqual([{ kind: "tokens", move: "swap", from: 0, to: 4 }])
    expect(state.tasks.map((task) => task.token)).toEqual(["number-5", "number-2", "number-3", "number-4", "number-1"])
    expect(state.tasks.map((task) => task.card)).toEqual(s.tasks.map((task) => task.card))
    expect(state.phase).toBe("take")
  })

  it("in mission 40, shift one token onto a task card that has none", () => {
    const s = newState(4, seedOf(1), 40)
    expect(viewOf(s, null).phase).toEqual({ kind: "tokens", move: "shift" })
    const t = by(s, s.commander, { type: "moveToken", from: 1, to: 6 })
    expect(t.tasks.map((task) => task.token)).toEqual(["number-1", null, "number-3", null, null, null, "number-2", null])
  })

  it("stay as laid when the commander moves none", () => {
    const s = newState(4, seedOf(1), 40)
    const { state, events } = said(s, { type: "skip", playerId: idAt(s, s.commander) })
    expect(events.map(({ event }) => event)).toEqual([{ kind: "tokens", move: "keep" }])
    expect(state.tasks).toEqual(s.tasks)
    expect(state.phase).toBe("take")
  })

  it("are moved once, by the commander only, from a task card with a token onto another one (INVALID_CHOICE)", () => {
    const swap = newState(4, seedOf(1), 23)
    const shift = newState(4, seedOf(1), 40)
    const other = (s: State) => (s.commander + 1) % 4
    expect(refusal(() => by(swap, other(swap), { type: "moveToken", from: 0, to: 1 }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => by(swap, other(swap), { type: "skip" }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => by(swap, swap.commander, { type: "moveToken", from: 2, to: 2 }))).toBe("INVALID_CHOICE")
    expect(refusal(() => by(swap, swap.commander, { type: "moveToken", from: 0, to: 5 }))).toBe("INVALID_CHOICE")
    expect(refusal(() => by(swap, swap.commander, { type: "moveToken", from: "0", to: 1 }))).toBe("INVALID_ACTION")
    expect(refusal(() => by(shift, shift.commander, { type: "moveToken", from: 0, to: 1 }))).toBe("INVALID_CHOICE")
    expect(refusal(() => by(shift, shift.commander, { type: "moveToken", from: 5, to: 6 }))).toBe("INVALID_CHOICE")
    const moved = by(swap, swap.commander, { type: "moveToken", from: 0, to: 1 })
    expect(refusal(() => by(moved, moved.commander, { type: "moveToken", from: 0, to: 1 }))).toBe("INVALID_PHASE")
    const none = newState(4, seedOf(1), 3)
    expect(refusal(() => by(none, none.commander, { type: "moveToken", from: 0, to: 1 }))).toBe("INVALID_PHASE")
  })

  it("come after JARVIS is seated, at two players", () => {
    const s = newState(2, seedOf(1), 23)
    expect(s.phase).toBe("seat")
    expect(by(s, s.commander, { type: "seatJarvis", after: "player" }).phase).toBe("tokens")
  })
})

describe("the commander's decision (missions 20, 27 and 37, pp. 17–18)", () => {
  it("lays the task cards face down to everybody until the pick, JARVIS's seat included", () => {
    const s = newState(4, seedOf(1), 20)
    expect(s.phase).toBe("decision")
    for (const viewer of [null, ...s.seats]) expect(viewOf(s, viewer).tasks.map((task) => task.card)).toEqual([null, null])
    const two = newState(2, seedOf(1), 27)
    expect(two.phase).toBe("seat")
    expect(viewOf(two, null).tasks.map((task) => task.card)).toEqual([null, null, null])
  })

  it("asks every member but the commander, one at a time, clockwise from the commander's left: the answers are public (reading 3)", () => {
    const s = newState(4, seedOf(1), 20)
    const [first, second, third] = asked(s) as [number, number, number]
    expect(waiting(s)).toEqual([idAt(s, first)])
    expect(viewOf(s, null).phase).toEqual({ kind: "answer", member: first, about: "decision", task: null })
    expect(refusal(() => by(s, second, { type: "answer", yes: true }))).toBe("NOT_YOUR_TURN")
    const { state, events } = said(s, { type: "answer", playerId: idAt(s, first), yes: true })
    expect(events.map(({ event }) => event)).toEqual([{ kind: "answer", member: first, yes: true }])
    expect(waiting(state)).toEqual([idAt(s, second)])
    const t = by(by(state, second, { type: "answer", yes: false }), third, { type: "answer", yes: true })
    expect([first, second, third, t.commander].map((member) => viewOf(t, idAt(t, first)).answers[member])).toEqual([true, false, true, null])
  })

  it("then has the commander pick another member, who takes every task, turned up", () => {
    const s = answered(newState(4, seedOf(1), 20))
    expect(waiting(s)).toEqual([idAt(s, s.commander)])
    expect(viewOf(s, null).phase).toEqual({ kind: "pick", about: "decision", task: null, allowed: asked(s) })
    const member = asked(s)[1]!
    const { state, events } = said(s, { type: "pick", playerId: idAt(s, s.commander), member })
    expect(events.map(({ event }) => event)).toEqual([{ kind: "assign", member, tasks: [0, 1], cards: s.tasks.map((task) => task.card) }])
    expect(state.tasks.map((task) => task.owner)).toEqual([member, member])
    expect(viewOf(state, null).tasks.map((task) => task.card)).toEqual(s.tasks.map((task) => task.card))
    expect(state.phase).toBe("distress")
  })

  it("has the commander answer for JARVIS at two players, and lets them pick it (open point \"a crew member in the special rules\")", () => {
    const start = newState(2, seedOf(1), 20)
    const s = by(start, start.commander, { type: "seatJarvis", after: "commander" })
    expect(asked(s)).toEqual([JARVIS, 1 - s.commander])
    expect(waiting(s)).toEqual([idAt(s, s.commander)])
    expect(viewOf(s, null).phase).toMatchObject({ kind: "answer", member: JARVIS })
    const t = answered(s)
    expect(t.answers[JARVIS]).toBe(false)
    expect(viewOf(t, null).phase).toMatchObject({ kind: "pick", allowed: [JARVIS, 1 - s.commander] })
    expect(by(t, t.commander, { type: "pick", member: JARVIS }).tasks.map((task) => task.owner)).toEqual([JARVIS, JARVIS])
  })

  it("refuses a pick before the answers, of the commander, of nobody or by another player, and an answer that is not yes or no or that nobody waits for", () => {
    const s = newState(4, seedOf(1), 20)
    expect(refusal(() => by(s, s.commander, { type: "pick", member: asked(s)[0] }))).toBe("INVALID_PHASE")
    expect(refusal(() => by(s, asked(s)[0]!, { type: "answer", yes: "maybe" }))).toBe("INVALID_ACTION")
    expect(refusal(() => by(s, asked(s)[0]!, { type: "take", task: 0 }))).toBe("INVALID_PHASE")
    const t = answered(s)
    expect(refusal(() => by(t, asked(t)[0]!, { type: "answer", yes: true }))).toBe("INVALID_PHASE")
    expect(refusal(() => by(t, asked(t)[0]!, { type: "pick", member: asked(t)[1] }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => by(t, t.commander, { type: "pick", member: t.commander }))).toBe("INVALID_TARGET")
    expect(refusal(() => by(t, t.commander, { type: "pick", member: 4 }))).toBe("INVALID_CHOICE")
    expect(refusal(() => by(t, t.commander, { type: "pick", member: "1" }))).toBe("INVALID_ACTION")
  })
})

describe("the commander's distribution (missions 24, 32, 36 and 43, p. 18)", () => {
  it("turns up one task card at a time, in the order they were laid: the others stay face down (reading 9)", () => {
    const { state: s, events } = setupOf(GAME, { players: players(4), options: { [MISSION]: 24 }, seed: seedOf(1) })
    expect(events.map(({ event }) => event)).toEqual([expect.objectContaining({ kind: "attempt" }), { kind: "turnUp", task: 0, card: s.tasks[0]!.card }])
    expect(viewOf(s, null).tasks.map((task) => task.card)).toEqual([s.tasks[0]!.card, null, null, null, null, null])
    expect(viewOf(s, null).phase).toEqual({ kind: "answer", member: asked(s)[0], about: "distribution", task: 0 })
  })

  it("asks every member but the commander about it, then the commander gives it to any member, themselves included, and turns up the next one", () => {
    const s = answered(newState(4, seedOf(1), 24), true)
    expect(viewOf(s, null).phase).toEqual({ kind: "pick", about: "distribution", task: 0, allowed: roundFrom(s, s.commander) })
    const { state, events } = said(s, { type: "pick", playerId: idAt(s, s.commander), member: s.commander })
    expect(events.map(({ event }) => event)).toEqual([
      { kind: "assign", member: s.commander, tasks: [0], cards: [s.tasks[0]!.card] },
      { kind: "turnUp", task: 1, card: s.tasks[1]!.card },
    ])
    expect(state.answers).toEqual([null, null, null, null])
    expect(viewOf(state, null).tasks.map((task) => task.card)).toEqual([s.tasks[0]!.card, s.tasks[1]!.card, null, null, null, null])
    expect(viewOf(state, null).phase).toMatchObject({ kind: "answer", about: "distribution", task: 1 })
  })

  it("keeps the end even: nobody may get a task that would leave them two more than another member (UNEVEN_DISTRIBUTION, open point \"an even distribution\")", () => {
    const start = newState(4, seedOf(1), 24)
    const commander = start.commander
    const [left, across, right] = asked(start) as [number, number, number]
    const two = [commander, commander].reduce(gave, start)
    expect(refusal(() => gave(two, commander))).toBe("UNEVEN_DISTRIBUTION")
    expect(viewOf(answered(two), null).phase).toMatchObject({ allowed: [left, across, right] })
    const four = [left, left].reduce(gave, two)
    expect(viewOf(answered(four), null).phase).toMatchObject({ allowed: [across, right] })
    const five = gave(four, across)
    expect(viewOf(answered(five), null).phase).toMatchObject({ allowed: [right] })
    expect(refusal(() => gave(five, across))).toBe("UNEVEN_DISTRIBUTION")
    const end = gave(five, right)
    expect([commander, left, across, right].map((member) => shares(end)[member])).toEqual([2, 2, 1, 1])
    expect(end.phase).toBe("distress")
  })

  it("ends even at every table under plain moves, its tokens going with the first cards (p. 18)", () => {
    for (const [n, mission] of [
      [2, 24],
      [3, 43],
      [4, 32],
      [5, 36],
    ] as const) {
      const s = playUntil(newState(n, seedOf(n), mission), (state) => state.tasks.every((task) => task.owner !== null))
      expect(Math.max(...shares(s)) - Math.min(...shares(s))).toBeLessThanOrEqual(1)
      expect(s.tasks.map((task) => task.token)).toEqual(newState(n, seedOf(n), mission).tasks.map((task) => task.token))
    }
  })
})

describe("the member the commander picks in missions 5, 33 and 41 (open point \"missions 5, 33 and 41\")", () => {
  it("is picked after a round of answers, well or ill in mission 5: another member, who must win no trick", () => {
    const s = newState(4, seedOf(1), 5)
    expect(s.phase).toBe("question")
    expect(viewOf(s, null).phase).toEqual({ kind: "answer", member: asked(s)[0], about: "question", task: null })
    const t = answered(s, true)
    expect(viewOf(t, null).phase).toEqual({ kind: "pick", about: "question", task: null, allowed: asked(t) })
    expect(refusal(() => by(t, t.commander, { type: "pick", member: t.commander }))).toBe("INVALID_TARGET")
    const member = asked(t)[2]!
    const { state, events } = said(t, { type: "pick", playerId: idAt(t, t.commander), member })
    expect(events.map(({ event }) => event)).toEqual([{ kind: "named", member, for: "no-trick" }])
    expect(viewOf(state, null).named).toEqual([member])
    expect(state.phase).toBe("distress")
  })

  it("must win one trick in mission 33, the first and the last in mission 41: JARVIS may be picked", () => {
    for (const [mission, rule] of [
      [33, "one-trick"],
      [41, "first-and-last"],
    ] as const) {
      const start = newState(2, seedOf(1), mission)
      const s = answered(by(start, start.commander, { type: "seatJarvis", after: "player" }))
      const { events } = said(s, { type: "pick", playerId: idAt(s, s.commander), member: JARVIS })
      expect(events.map(({ event }) => event)).toEqual([{ kind: "named", member: JARVIS, for: rule }])
    }
  })

  it("is picked again at each attempt", () => {
    const lost = [0, 1, 2, 3, 4, 5]
      .map((i) => playUntil(newState(4, seedOf(i), 5), (s) => s.attempt === 2, 10_000))
      .find((s) => s.attempt === 2)!
    expect([lost.phase, lost.named]).toEqual(["question", []])
  })
})

describe("mission 11's member with no radio (open point \"mission 11\")", () => {
  it("is named by the commander once the tasks are taken, the commander included, and does not communicate in this attempt (RADIO_SILENCED)", () => {
    const s = at(4, 11, "silence")
    expect(s.tasks.every((task) => task.owner !== null)).toBe(true)
    expect(waiting(s)).toEqual([idAt(s, s.commander)])
    expect(viewOf(s, null).phase).toEqual({ kind: "pick", about: "silence", task: null, allowed: roundFrom(s, s.commander) })
    const { state, events } = said(s, { type: "pick", playerId: idAt(s, s.commander), member: s.commander })
    expect(events.map(({ event }) => event)).toEqual([{ kind: "named", member: s.commander, for: "silence" }])
    const t = playUntil(state, (next) => next.phase === "tricks")
    expect(viewOf(t, idAt(t, t.commander)).me!.communicable).toEqual([])
    expect(waiting(t)).not.toContain(idAt(t, t.commander))
    expect(refusal(() => by(t, t.commander, { type: "communicate", card: t.hands[t.commander]![0] }))).toBe("RADIO_SILENCED")
  })

  it("may be JARVIS at two players, which silences nobody", () => {
    const s = at(2, 11, "silence")
    expect(viewOf(s, null).phase).toMatchObject({ allowed: expect.arrayContaining([JARVIS, 0, 1]) })
    const t = playUntil(by(s, s.commander, { type: "pick", member: JARVIS }), (next) => next.phase === "tricks")
    expect(t.named).toEqual([JARVIS])
    expect(waiting(t)).toEqual(t.seats)
  })
})
