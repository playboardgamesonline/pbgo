import { describe, expect, it } from "vitest"
import type { Token } from "./catalogue"
import { comesBefore, verdictOf } from "./judge"
import { JARVIS } from "./machine"
import { type RigTask, act, idAt, newState, playTrick, refusal, rigged, said, seedOf, toPlay, viewOf, waiting } from "./test-utils"
import { progress } from "./turns"
import type { State } from "./types"

/** Takes the first task card left for whoever's turn it is, `count` times. */
function takeFirst(state: State, count: number): State {
  let s = state
  for (let i = 0; i < count; i++) s = act(s, { type: "take", playerId: waiting(s)[0]!, task: s.tasks.findIndex((task) => task.owner === null) })
  return s
}

describe("taking the task cards in turn (pp. 8–9)", () => {
  it("starts with the commander, then goes clockwise, one card at a time, round after round", () => {
    const s = newState(4, seedOf(2), 10)
    const takers: number[] = []
    let t = s
    while (t.phase === "take") {
      const [who] = waiting(t)
      takers.push(t.seats.indexOf(who!))
      expect(viewOf(t, null).phase).toEqual({ kind: "take", member: takers.at(-1) })
      t = takeFirst(t, 1)
    }
    const c = s.commander
    expect(takers).toEqual([c, (c + 1) % 4, (c + 2) % 4, (c + 3) % 4])
    expect(t.tasks.map((task) => task.owner)).toEqual(takers)
  })

  it("goes round again when there are more task cards than members", () => {
    const s = newState(3, seedOf(4), 15)
    const c = s.commander
    expect(takeFirst(s, 4).tasks.map((task) => task.owner)).toEqual([c, (c + 1) % 3, (c + 2) % 3, c])
  })

  it("lets a member take any card left, not only the first", () => {
    const s = newState(4, seedOf(2), 10)
    const t = act(s, { type: "take", playerId: idAt(s, s.commander), task: 3 })
    expect(t.tasks.map((task) => task.owner)).toEqual([null, null, null, s.commander])
  })

  it("says who took which card in the log", () => {
    const s = newState(4, seedOf(2), 10)
    expect(said(s, { type: "take", playerId: idAt(s, s.commander), task: 2 }).events.map(({ event }) => event)).toEqual([{ kind: "take", member: s.commander, task: 2 }])
  })

  it("refuses a card already taken or none (INVALID_CHOICE), a task that is not a number (INVALID_ACTION) and a member whose turn it is not (NOT_YOUR_TURN)", () => {
    const s = newState(4, seedOf(2), 10)
    const t = act(s, { type: "take", playerId: idAt(s, s.commander), task: 0 })
    const next = waiting(t)[0]!
    expect(refusal(() => act(t, { type: "take", playerId: next, task: 0 }))).toBe("INVALID_CHOICE")
    expect(refusal(() => act(t, { type: "take", playerId: next, task: 4 }))).toBe("INVALID_CHOICE")
    expect(refusal(() => act(t, { type: "take", playerId: next, task: -1 }))).toBe("INVALID_CHOICE")
    expect(refusal(() => act(t, { type: "take", playerId: next, task: 1.5 }))).toBe("INVALID_ACTION")
    expect(refusal(() => act(t, { type: "take", playerId: idAt(t, s.commander), task: 1 }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => act(t, { type: "play", playerId: next, card: t.hands[t.seats.indexOf(next)]![0]! }))).toBe("INVALID_PHASE")
  })

  it("ends with the last card taken: the crew may send the distress signal, then the commander leads the first trick (pp. 10, 12)", () => {
    const s = newState(4, seedOf(2), 10)
    const t = takeFirst(s, 4)
    expect(t.phase).toBe("distress")
    const u = toPlay(t)
    expect(waiting(u)).toEqual([idAt(u, s.commander)])
    expect(viewOf(u, null).phase).toMatchObject({ kind: "play", trick: 1, member: s.commander, led: null })
  })

  it("lets the commander take JARVIS's cards on its turn, at two players (p. 20)", () => {
    const s = newState(2, seedOf(1), 4)
    const c = s.commander
    const t = act(s, { type: "seatJarvis", playerId: idAt(s, c), after: "commander" })
    const takers: string[] = []
    let u = t
    while (u.phase === "take") {
      takers.push(waiting(u)[0]!)
      u = takeFirst(u, 1)
    }
    expect(takers).toEqual([idAt(s, c), idAt(s, c), idAt(s, 1 - c)])
    expect(u.tasks.map((task) => task.owner)).toEqual([c, JARVIS, 1 - c])
  })
})

/** Four players with the commander in seat 0; seat 1 owns the pink 9, seat 2 the blue 1. */
const tasksTable = (tasks: RigTask[] = [{ card: "pink-9", owner: 1 }, { card: "blue-1", owner: 2 }]): State =>
  rigged(4, {
    hands: [
      ["pink-5", "rocket-4", "blue-2", "green-4"],
      ["pink-9", "blue-9", "rocket-1", "green-5"],
      ["blue-1", "yellow-7", "rocket-2", "green-6"],
      ["pink-1", "yellow-9", "green-9", "green-7"],
    ],
    tasks,
  })

describe("fulfilling a task (p. 10)", () => {
  it("is winning the trick that holds its card, by its owner: the view turns it done, the log says so", () => {
    const s = playTrick(tasksTable(), ["pink-5", "pink-9", "yellow-7"])
    const { state, events } = said(s, { type: "play", playerId: idAt(s, 3), card: s.hands[3]![0]! })
    expect(events.map(({ event }) => event.kind)).toEqual(["play", "trick", "fulfilled"])
    expect(events.at(-1)!.event).toEqual({ kind: "fulfilled", member: 1, tasks: [0] })
    expect(viewOf(state, null).tasks.map((task) => task.done)).toEqual([true, false])
    expect(verdictOf(state)).toBeNull()
  })

  it("loses the attempt at once when another member wins the trick that holds a task's card", () => {
    const s = playTrick(tasksTable(), ["pink-5", "pink-9", "yellow-7", "pink-1"])
    const t = playTrick(s, ["blue-9", "blue-1", "yellow-9", "blue-2"])
    expect(verdictOf(t)).toEqual({ kind: "lost", reason: "task", trick: 2 })
    expect(viewOf(t, null).tasks.map((task) => task.done)).toEqual([true, false])
  })

  it("wins the attempt at once when the last task is fulfilled", () => {
    const s = playTrick(tasksTable([{ card: "pink-9", owner: 1 }]), ["pink-5", "pink-9", "yellow-7", "pink-1"])
    expect(verdictOf(s)).toEqual({ kind: "won", trick: 1 })
    expect(viewOf(s, null).phase).toEqual({ kind: "won" })
  })

  it("fulfils several tasks in one trick", () => {
    const s = playTrick(
      tasksTable([
        { card: "pink-9", owner: 1 },
        { card: "pink-1", owner: 1 },
        { card: "blue-1", owner: 2 },
      ]),
      ["pink-5", "pink-9", "yellow-7", "pink-1"],
    )
    expect(viewOf(s, null).tasks.map((task) => task.done)).toEqual([true, true, false])
  })
})

describe("the order of the task tokens (pp. 14–16)", () => {
  /** The two tasks of seat 1: the pink 9, won in trick 1, then the blue 9, won in trick 2; the token on each decides whether the order holds. */
  const twoTasks = (first: Token | null, second: Token | null): RigTask[] => [
    { card: "pink-9", owner: 1, token: first },
    { card: "blue-9", owner: 1, token: second },
  ]

  it.each<[Token | null, Token | null]>([
    ["number-1", "number-2"],
    ["number-2", null],
    ["number-1", "arrow-1"],
    ["number-3", "omega"],
    [null, "omega"],
    ["arrow-1", "omega"],
    ["arrow-1", "arrow-2"],
    [null, null],
    [null, "arrow-1"],
    ["arrow-2", null],
  ])("keeps the order with %s fulfilled before %s: the attempt is won", (first, second) => {
    const s = playTrick(tasksTable(twoTasks(first, second)), ["pink-5", "pink-9", "yellow-7", "pink-1", "blue-9", "blue-1", "yellow-9", "blue-2"])
    expect(verdictOf(s)).toEqual({ kind: "won", trick: 2 })
    expect(viewOf(s, null).tasks.map((task) => task.done)).toEqual([true, true])
  })

  it.each<[Token | null, Token | null]>([
    ["number-2", "number-1"],
    [null, "number-1"],
    ["arrow-1", "number-1"],
    ["omega", "number-1"],
    ["omega", null],
    ["omega", "arrow-1"],
    ["arrow-2", "arrow-1"],
  ])("loses the attempt at once with %s fulfilled before %s", (first, second) => {
    const s = playTrick(tasksTable(twoTasks(first, second)), ["pink-5", "pink-9", "yellow-7", "pink-1"])
    expect(verdictOf(s)).toEqual({ kind: "lost", reason: "order", trick: 1 })
  })

  it("puts the Ω task after every other, those with no token included", () => {
    const s = playTrick(tasksTable([...twoTasks(null, "omega"), { card: "yellow-1", owner: 3 }]), ["pink-5", "pink-9", "yellow-7", "pink-1", "blue-9", "blue-1", "yellow-9", "blue-2"])
    expect(verdictOf(s)).toEqual({ kind: "lost", reason: "order", trick: 2 })
  })

  it("holds two tasks fulfilled in the same trick in order, whatever their tokens (open point \"tasks with tokens won in the same trick\")", () => {
    for (const [first, second] of [
      ["number-2", "number-1"],
      ["omega", null],
      ["arrow-2", "arrow-1"],
    ] as [Token | null, Token | null][]) {
      const s = playTrick(
        tasksTable([
          { card: "pink-9", owner: 1, token: first },
          { card: "pink-1", owner: 1, token: second },
        ]),
        ["pink-5", "pink-9", "yellow-7", "pink-1"],
      )
      expect(verdictOf(s)).toEqual({ kind: "won", trick: 1 })
    }
  })

  it("puts the numbers first in their order, the Ω last, each arrow after the arrows below it, and no order between tasks with no token or arrows and tasks with no token", () => {
    expect(comesBefore("number-1", "number-2")).toBe(true)
    expect(comesBefore("number-2", "number-1")).toBe(false)
    expect(comesBefore("number-5", null)).toBe(true)
    expect(comesBefore("number-5", "arrow-1")).toBe(true)
    expect(comesBefore("number-1", "omega")).toBe(true)
    expect(comesBefore(null, "omega")).toBe(true)
    expect(comesBefore("arrow-4", "omega")).toBe(true)
    expect(comesBefore("omega", null)).toBe(false)
    expect(comesBefore("arrow-1", "arrow-2")).toBe(true)
    expect(comesBefore("arrow-2", "arrow-1")).toBe(false)
    expect(comesBefore(null, "arrow-1")).toBe(false)
    expect(comesBefore("arrow-1", null)).toBe(false)
    expect(comesBefore(null, null)).toBe(false)
    expect(comesBefore("omega", "omega")).toBe(false)
  })
})

describe("progress", () => {
  it("is the share of the tasks fulfilled in the attempt going on", () => {
    const s = tasksTable()
    expect(progress(s)).toBe(0)
    expect(progress(playTrick(s, ["pink-5", "pink-9", "yellow-7", "pink-1"]))).toBe(50)
  })
})
