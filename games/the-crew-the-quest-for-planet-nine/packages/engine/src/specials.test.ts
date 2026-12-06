import { viewLog } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import type { CardKey, TaskKey } from "./catalogue"
import { GAME } from "./game"
import { verdictOf } from "./judge"
import { JARVIS, heldBy } from "./machine"
import { type RigTask, act, card, handOf, idAt, names, newState, plainMove, playTrick, rigged, said, seedOf, viewOf } from "./test-utils"
import type { Action, CrewEvent, Outcome, State } from "./types"

/** Plays `action` for the player in `seat`. */
const by = (s: State, seat: number, action: Record<string, unknown>): State => act(s, { ...action, playerId: idAt(s, seat) } as Action)

/** A play as a test lays it: the member, and the face of the card. */
type Laid = [member: number, card: CardKey]

/** Faces that name no special rule: no pink, no 1, no 9, no rocket. */
const PLAIN: CardKey[] = (["blue", "green", "yellow"] as const).flatMap((color) => ([2, 3, 4, 5, 6, 7, 8] as const).map((value): CardKey => `${color}-${value}`))

/** The tricks of an attempt, in order: a number is a trick won by that member with a plain card, a list of plays a trick as laid (its first play leads). Every card is played once. */
function tricksOf(...tricks: (number | Laid[])[]): Laid[][] {
  const used = new Set(tricks.flatMap((trick) => (typeof trick === "number" ? [] : trick.map(([, key]) => key))))
  const free = PLAIN.filter((key) => !used.has(key))
  let next = 0
  return tricks.map((trick) => (typeof trick === "number" ? [[trick, free[next++]!]] : trick))
}

/**
 * The verdict on an attempt of mission `mission` at `n` players from its tricks alone: the judge reads who won each trick, with which card, and the cards in it, so a trick is laid here with the plays
 * that matter. `named` is who the special rules name, `commander` the commander (seat 0 unless given), `tasks` the task cards.
 */
function judged(n: number, mission: number, tricks: Laid[][], setup: { named?: number[]; commander?: number; tasks?: RigTask[] } = {}): Outcome | null {
  const s = rigged(n, { mission, hands: Array.from({ length: n }, () => []), named: setup.named, commander: setup.commander ?? 0, tasks: setup.tasks })
  s.tricks = tricks.map((trick) => trick.map(([member, key]) => ({ member, card: card(s, key) })))
  return verdictOf(s)
}

const won = (trick: number): Outcome => ({ kind: "won", trick })
const lost = (reason: Extract<Outcome, { kind: "lost" }>["reason"], trick: number): Outcome => ({ kind: "lost", reason, trick })

/** The events of a list of log entries, of one kind. */
const eventsOf = <K extends CrewEvent["kind"]>(entries: readonly { event: CrewEvent }[], kind: K): Extract<CrewEvent, { kind: K }>[] =>
  entries.flatMap(({ event }) => (event.kind === kind ? [event as Extract<CrewEvent, { kind: K }>] : []))

describe("missions 9 and 26: tricks won with a color 1 (open point \"won with a card\")", () => {
  it("complete mission 9 at once with the first trick won by a 1 of a color: a 1 that loses its trick, or the rocket 1, does not count", () => {
    expect(judged(4, 9, tricksOf([[0, "pink-1"], [1, "pink-5"]], [[2, "rocket-1"]]))).toBeNull()
    expect(judged(4, 9, tricksOf([[0, "pink-1"], [1, "pink-5"]], [[1, "blue-1"], [2, "green-3"]]))).toEqual(won(2))
  })

  it("complete mission 26 with the second, and lose an attempt that has not by its last trick", () => {
    expect(judged(4, 26, tricksOf([[0, "pink-1"]]))).toBeNull()
    expect(judged(4, 26, tricksOf([[0, "pink-1"]], 1, [[2, "green-1"], [3, "blue-4"]]))).toEqual(won(3))
    expect(judged(4, 26, tricksOf([[0, "pink-1"]], 1, 2, 3, 0, 1, 2, 3, 0, 1))).toEqual(lost("open", 10))
  })

  it("end the game as the trick is played", () => {
    const s = rigged(4, { mission: 9, hands: [["blue-1", "rocket-4"], ["pink-9", "green-2"], ["green-3", "yellow-7"], ["pink-1", "yellow-9"]] })
    const t = playTrick(s, ["blue-1", "pink-9", "green-3", "pink-1"])
    expect(viewOf(t, null).outcome).toEqual(won(1))
    expect(GAME.isOver(t)).toBe(true)
  })
})

describe("missions 13 and 44: a trick won by each rocket (open point \"won with a card\")", () => {
  it("complete mission 13 once each rocket has won a trick, in any order", () => {
    expect(judged(4, 13, tricksOf([[0, "rocket-2"]], 1, [[1, "rocket-1"]], [[2, "rocket-4"]]))).toBeNull()
    expect(judged(4, 13, tricksOf([[0, "rocket-2"]], 1, [[1, "rocket-1"]], [[2, "rocket-4"]], [[3, "rocket-3"]]))).toEqual(won(5))
  })

  it("play mission 13 to its end once a rocket has lost its trick: the attempt can no longer succeed (open point \"when an attempt ends\")", () => {
    expect(judged(4, 13, tricksOf([[0, "rocket-2"], [1, "rocket-3"]], 0, 1, 2))).toBeNull()
    expect(judged(4, 13, tricksOf([[0, "rocket-2"], [1, "rocket-3"]], 0, 1, 2, 3, 0, 1, 2, 3, 0))).toEqual(lost("open", 10))
  })

  it("lose mission 44 at once when a rocket wins out of the order 1, 2, 3, 4, and complete it in that order", () => {
    expect(judged(4, 44, tricksOf([[0, "rocket-2"]]))).toEqual(lost("rockets", 1))
    expect(judged(4, 44, tricksOf([[0, "rocket-1"]], 2, [[1, "rocket-3"], [2, "rocket-2"]]))).toEqual(lost("rockets", 3))
    expect(judged(4, 44, tricksOf([[0, "rocket-1"]], [[1, "rocket-2"]], 3, [[2, "rocket-3"]], [[3, "rocket-4"]]))).toEqual(won(5))
  })
})

describe("missions 16 and 17: no trick won by a 9 (open point \"won with a card\")", () => {
  it("lose at once when a 9 wins a trick; a 9 that loses its trick breaks nothing", () => {
    expect(judged(4, 16, tricksOf([[0, "pink-9"], [1, "pink-2"]]))).toEqual(lost("nine", 1))
    expect(judged(4, 16, tricksOf([[0, "pink-9"], [1, "rocket-1"]], 1))).toBeNull()
    expect(judged(4, 17, tricksOf(0, [[1, "blue-9"]]), { tasks: [{ card: "yellow-2", owner: 0 }] })).toEqual(lost("nine", 2))
  })

  it("complete mission 16 with its last trick when no 9 has won one", () => {
    expect(judged(4, 16, tricksOf(0, 1, 2, 3, 0, 1, 2, 3, 0, [[1, "green-9"], [2, "rocket-1"]]))).toEqual(won(10))
  })

  it("are judged as the trick is played: the log says why the attempt is lost", () => {
    const s = rigged(4, { mission: 16, hands: [["pink-9", "rocket-4"], ["pink-2", "green-2"], ["green-3", "yellow-7"], ["pink-1", "yellow-9"]] })
    const before = playTrick(s, ["pink-9", "pink-2", "green-3"])
    const { state, events } = said(before, { type: "play", playerId: idAt(before, 3), card: card(before, "pink-1") })
    expect(events.at(-1)!.event).toEqual({ kind: "lost", reason: "nine", trick: 1 })
    expect(viewOf(state, null).phase).toMatchObject({ kind: "lost", reason: "nine", trick: 1 })
  })
})

describe("missions 29 and 34: no member two tricks ahead, the commander's first and last tricks (open point \"the balance rule\")", () => {
  it("lose at once when a member has won two tricks more than another, JARVIS counted", () => {
    expect(judged(4, 29, tricksOf(0, 1, 2, 3, 0))).toBeNull()
    expect(judged(4, 29, tricksOf(0, 0))).toEqual(lost("balance", 2))
    expect(judged(4, 29, tricksOf(0, 1, 2, 0))).toEqual(lost("balance", 4))
    expect(judged(2, 29, tricksOf(0, 1, 0))).toEqual(lost("balance", 3))
  })

  it("complete mission 29 with a last trick that keeps the balance", () => {
    expect(judged(4, 29, tricksOf(0, 1, 2, 3, 3, 2, 1, 0, 0, 1))).toEqual(won(10))
  })

  it("in mission 34, lose at once when another member than the commander wins the first or the last trick", () => {
    expect(judged(4, 34, tricksOf(1), { commander: 0 })).toEqual(lost("commander", 1))
    expect(judged(4, 34, tricksOf(0, 1, 2, 3, 1, 2, 3, 0, 2, 3), { commander: 0 })).toEqual(lost("commander", 10))
    expect(judged(4, 34, tricksOf(0, 1, 2, 3, 1, 2, 3, 0, 2, 0), { commander: 0 })).toEqual(won(10))
  })
})

describe("the member the commander picked in missions 5, 33 and 41 (open point \"missions 5, 33 and 41\")", () => {
  const named = { named: [2] }

  it("loses mission 5 at once by winning a trick, and completes it by winning none", () => {
    expect(judged(4, 5, tricksOf(0, 1, 3, 2), named)).toEqual(lost("named", 4))
    expect(judged(4, 5, tricksOf(0, 1, 3, 0, 1, 3, 0, 1, 3, 0), named)).toEqual(won(10))
  })

  it("in mission 33, wins exactly one trick, not with a rocket: a second trick or a rocket loses at once, none by the last trick loses then", () => {
    expect(judged(4, 33, tricksOf(2, 0, 2), named)).toEqual(lost("named", 3))
    expect(judged(4, 33, tricksOf(0, [[2, "rocket-1"]]), named)).toEqual(lost("named", 2))
    expect(judged(4, 33, tricksOf(0, 1, 3, 0, 1, 3, 0, 1, 3, 0), named)).toEqual(lost("named", 10))
    expect(judged(4, 33, tricksOf(0, 1, 3, 0, 2, 3, 0, 1, 3, 0), named)).toEqual(won(10))
  })

  it("in mission 41, wins the first and the last trick and no other, neither with a rocket", () => {
    expect(judged(4, 41, tricksOf(1), named)).toEqual(lost("named", 1))
    expect(judged(4, 41, tricksOf([[2, "rocket-1"]]), named)).toEqual(lost("named", 1))
    expect(judged(4, 41, tricksOf(2, 0, 2), named)).toEqual(lost("named", 3))
    expect(judged(4, 41, tricksOf(2, 0, 1, 3, 0, 1, 3, 0, 1, [[2, "rocket-2"]]), named)).toEqual(lost("named", 10))
    expect(judged(4, 41, tricksOf(2, 0, 1, 3, 0, 1, 3, 0, 1, 2), named)).toEqual(won(10))
  })
})

describe("mission 46: the pink 9 (open point \"the pink nine\")", () => {
  it("has its holder announced once the hands are final, before the first trick: the member on their left wins the pink cards", () => {
    const s = [0, 1, 2].reduce((state, seat) => by(state, seat, { type: "skip" }), newState(4, seedOf(1), 46))
    const { state, events } = said(s, { type: "skip", playerId: idAt(s, 3) })
    const holder = [0, 1, 2, 3].find((seat) => handOf(state, seat).includes("pink-9"))!
    const member = (holder + 1) % 4
    expect(events.map(({ event }) => event)).toEqual([
      { kind: "passed", about: "distress" },
      { kind: "pinkNine", holder, member },
    ])
    expect(viewOf(state, null).named).toEqual([member])
  })

  it("finds the holder after the distress signal's pass", () => {
    const start = newState(4, seedOf(1), 46)
    const sent = [1, 2, 3].reduce((state, seat) => by(state, seat, { type: "accept" }), by(start, 0, { type: "propose", side: "left" }))
    const holder = [0, 1, 2, 3].find((seat) => handOf(sent, seat).includes("pink-9"))!
    const given = sent.hands.map((hand, seat) => (seat === holder ? card(sent, "pink-9") : hand.find((id) => !names(sent, [id])[0]!.startsWith("rocket"))!))
    const passed = given.slice(0, 3).reduce((state, gift, seat) => by(state, seat, { type: "give", card: gift }), sent)
    const { state, events } = said(passed, { type: "give", playerId: idAt(passed, 3), card: given[3]! })
    expect(handOf(state, (holder + 1) % 4)).toContain("pink-9")
    expect(eventsOf(events, "pinkNine")).toEqual([{ kind: "pinkNine", holder: (holder + 1) % 4, member: (holder + 2) % 4 }])
  })

  it("names JARVIS as the holder at two players, without saying which of its cards", () => {
    const s = rigged(2, {
      mission: 46,
      phase: "distress",
      hands: [
        ["pink-2", "rocket-4"],
        ["green-2", "blue-3"],
      ],
      jarvis: { up: ["yellow-5"], down: ["pink-9"] },
    })
    const { state, events } = said(by(s, 0, { type: "skip" }), { type: "skip", playerId: idAt(s, 1) })
    expect(events.at(-1)!.event).toEqual({ kind: "pinkNine", holder: JARVIS, member: 0 })
    expect(state.named).toEqual([0])
    expect(heldBy(state, JARVIS)).toContain(card(state, "pink-9"))
  })

  it("loses at once when another member wins a trick that holds a pink card; the other tricks go to anyone", () => {
    const pink = { named: [3] }
    expect(judged(4, 46, tricksOf(0, 1, [[3, "blue-7"], [1, "pink-3"]]), pink)).toBeNull()
    expect(judged(4, 46, tricksOf(0, [[2, "blue-8"], [3, "pink-3"]]), pink)).toEqual(lost("pink", 2))
    expect(judged(4, 46, tricksOf(0, 1, 2, [[3, "pink-2"]], 0, 1, 2, [[3, "pink-6"], [0, "pink-4"]], 1, 2), pink)).toEqual(won(10))
  })
})

describe("mission 48: the Ω task in the last trick (open point \"mission 48\")", () => {
  const tasks: RigTask[] = [
    { card: "pink-3", owner: 0 },
    { card: "pink-4", owner: 1 },
    { card: "pink-5", token: "omega", owner: 2 },
  ]

  it("loses at once when the Ω task is fulfilled before the last trick, the others fulfilled or not", () => {
    expect(judged(4, 48, tricksOf([[0, "pink-3"]], [[1, "pink-4"]], [[2, "pink-5"]]), { tasks })).toEqual(lost("omega", 3))
    expect(judged(4, 7, tricksOf([[0, "pink-3"]], [[1, "pink-4"]], [[2, "pink-5"]]), { tasks })).toEqual(won(3))
  })

  it("is completed by the last trick when it fulfils the Ω task", () => {
    expect(judged(4, 48, tricksOf([[0, "pink-3"]], [[1, "pink-4"]], 0, 1, 2, 3, 0, 1, 2, [[2, "pink-5"]]), { tasks })).toEqual(won(10))
  })
})

describe("mission 50: the roles (open point \"the roles\")", () => {
  const roles = { named: [1, 2] }

  it("is completed when the first role wins the first four tricks, the second the last, and neither one wins between", () => {
    expect(judged(4, 50, tricksOf(1, 1, 1, 1, 0, 3, 0, 3, 0, 2), roles)).toEqual(won(10))
    expect(judged(5, 50, tricksOf(1, 1, 1, 1, 0, 3, 4, 2), roles)).toEqual(won(8))
  })

  it("is lost at once by any other winner", () => {
    expect(judged(4, 50, tricksOf(1, 0), roles)).toEqual(lost("roles", 2))
    expect(judged(4, 50, tricksOf(1, 1, 1, 1, 1), roles)).toEqual(lost("roles", 5))
    expect(judged(4, 50, tricksOf(1, 1, 1, 1, 0, 2), roles)).toEqual(lost("roles", 6))
    expect(judged(4, 50, tricksOf(1, 1, 1, 1, 0, 3, 0, 3, 0, 3), roles)).toEqual(lost("roles", 10))
  })
})

describe("mission 12: the draws after the first trick (open point \"mission 12\")", () => {
  /** Four players with three cards each, the commander in seat 0; seat 1 communicates its only green, and nobody can fulfil the task. */
  const table = (task: TaskKey = "yellow-1"): State => {
    const s = rigged(4, {
      mission: 12,
      hands: [
        ["pink-5", "rocket-4", "blue-2"],
        ["pink-9", "blue-9", "green-5"],
        ["green-3", "yellow-7", "rocket-2"],
        ["pink-1", "yellow-9", "green-9"],
      ],
      tasks: [{ card: task, owner: 3 }],
    })
    return by(s, 1, { type: "communicate", card: card(s, "green-5") })
  }

  /** The first trick played to its last card, and what that card said. */
  const firstTrick = (s: State) => {
    const before = playTrick(s, ["pink-5", "pink-9", "yellow-7"])
    return { before, ...said(before, { type: "play", playerId: idAt(before, 3), card: card(before, "pink-1") }) }
  }

  it("makes every member draw a card at random from the member on their right, all at once, right after the first trick", () => {
    const { before, state, events } = firstTrick(table())
    const draws = eventsOf(events, "draw")
    expect(draws.map(({ from, to }) => [from, to])).toEqual([
      [3, 0],
      [0, 1],
      [1, 2],
      [2, 3],
    ])
    const held = before.hands.map((hand) => hand.filter((id) => id !== card(before, "pink-1")))
    for (const { from, to, card: drawn } of draws) {
      expect(held[from]).toContain(drawn!.id)
      expect(state.hands[to]).toContain(drawn!.id)
    }
    expect(state.hands.map((hand) => hand.length)).toEqual([2, 2, 2, 2])
  })

  it("never draws a communicated card: it lies on the table (reading 5)", () => {
    const { state, events } = firstTrick(table())
    expect(eventsOf(events, "draw").find((draw) => draw.to === 2)!.card!.type).toBe("blue-9")
    expect(handOf(state, 1)).toContain("green-5")
  })

  it("tells each draw to its two players only", () => {
    const { events } = firstTrick(table())
    const seen = viewLog(events, idAt(table(), 0)).filter((event) => event.kind === "draw")
    expect(seen.map((draw) => [draw.from, draw.to, draw.card !== undefined])).toEqual([
      [3, 0, true],
      [0, 1, true],
      [1, 2, false],
      [2, 3, false],
    ])
    expect(viewLog(events, null).filter((event) => event.kind === "draw" && event.card !== undefined)).toEqual([])
  })

  it("has the two players draw from each other at two players, JARVIS taking part in neither", () => {
    const s = rigged(2, {
      mission: 12,
      hands: [
        ["pink-5", "rocket-4", "blue-2"],
        ["pink-9", "blue-9", "green-5"],
      ],
      jarvis: { up: ["pink-2", "green-7"], down: ["yellow-3", "yellow-4"] },
      tasks: [{ card: "yellow-1", owner: 1 }],
    })
    const before = playTrick(s, ["pink-5", "pink-9"])
    const { state, events } = said(before, { type: "play", playerId: idAt(before, 0), card: card(before, "pink-2") })
    expect(eventsOf(events, "draw").map(({ from, to }) => [from, to])).toEqual([
      [1, 0],
      [0, 1],
    ])
    expect(names(state, heldBy(state, JARVIS)).sort()).toEqual(["green-7", "yellow-3", "yellow-4"])
  })

  it("draws after the first trick only, and not when it lost the attempt", () => {
    let s = firstTrick(table()).state
    const kinds: string[] = []
    while (s.tricks.length < 2) {
      const next = said(s, plainMove(s))
      kinds.push(...next.events.map(({ event }) => event.kind))
      s = next.state
    }
    expect(kinds).toContain("trick")
    expect(kinds).not.toContain("draw")
    const { events } = firstTrick(table("pink-1"))
    expect(events.map(({ event }) => event.kind)).toEqual(["play", "trick", "lost"])
  })
})
