import { describe, expect, it } from "vitest"
import { CATALOGUE, COMMANDER_CARD, TASK_KEYS } from "./catalogue"
import { JARVIS, idOf, membersOf } from "./machine"
import { MISSION } from "./options"
import { setupGame, setupStep } from "./setup"
import { handOf, names, newState, phaseOf, players, refusal, seedOf, viewOf } from "./test-utils"
import type { State } from "./types"

/** Every card of the attempt, wherever it lies: the hands, then JARVIS's rows. */
const everyCard = (s: State): number[] => [...s.hands.flat(), ...(s.jarvis ? [...s.jarvis.up, ...s.jarvis.down].filter((card): card is number => card !== null) : [])]

describe("the deal (p. 8)", () => {
  it.each([
    [3, [13, 13, 13]],
    [4, [10, 10, 10, 10]],
    [5, [8, 8, 8, 8, 8]],
  ])("deals the 40 playing cards at %i players, with the 40th card to one member at three (open point 3)", (n, sizes) => {
    for (let i = 0; i < 6; i++) {
      const s = newState(n, seedOf(i))
      expect(everyCard(s).sort((a, b) => a - b)).toEqual([...s.ids].sort((a, b) => a - b))
      const lengths = s.hands.map((hand) => hand.length)
      const extra = lengths.findIndex((length, seat) => length !== sizes[seat])
      if (n === 3) {
        expect(lengths.filter((length) => length === 14)).toHaveLength(1)
        expect(lengths[extra]).toBe(14)
      } else expect(lengths).toEqual(sizes)
    }
  })

  it("says in the log who got the 40th card at three players, drawn at random: not always the same member", () => {
    const extras = new Set<number | null>()
    for (let i = 0; i < 12; i++) {
      const { state, events } = setupStep({ players: players(3), seed: seedOf(i) })
      const entry = events.find(({ event }) => event.kind === "attempt")!.event
      expect(entry).toMatchObject({ kind: "attempt", number: 1 })
      const extra = entry.kind === "attempt" ? entry.extra : null
      expect(state.hands[extra!]).toHaveLength(14)
      extras.add(extra)
    }
    expect(extras.size).toBeGreaterThan(1)
    expect(setupStep({ players: players(4), seed: seedOf(0) }).events[0]!.event).toMatchObject({ kind: "attempt", extra: null })
  })

  it("lays JARVIS's rows at two players, seven face down with seven face up on them, never with the rocket 4, and gives each player 13 cards (pp. 19–20)", () => {
    for (let i = 0; i < 8; i++) {
      const s = newState(2, seedOf(i))
      expect(s.jarvis!.down).toHaveLength(7)
      expect(s.jarvis!.up).toHaveLength(7)
      expect(s.hands.map((hand) => hand.length)).toEqual([13, 13])
      expect(everyCard(s)).toHaveLength(40)
      expect(names(s, [...s.jarvis!.up, ...s.jarvis!.down] as number[])).not.toContain(COMMANDER_CARD)
    }
    expect(newState(3).jarvis).toBeNull()
  })

  it("makes the holder of the rocket 4 the commander, always a player (p. 8)", () => {
    for (const n of [2, 3, 4, 5])
      for (let i = 0; i < 6; i++) {
        const s = newState(n, seedOf(i))
        expect(s.hands[s.commander]).toContain(idOf(s, COMMANDER_CARD))
        expect(s.commander).toBeLessThan(n)
      }
  })

  it("seats the crew in seat order, JARVIS as member 2 at two players until the commander seats it", () => {
    expect(membersOf(newState(4))).toEqual([0, 1, 2, 3])
    expect(newState(4).order).toEqual([0, 1, 2, 3])
    expect(newState(2).order).toEqual([0, 1, JARVIS])
  })

  it("gives every card an opaque id: the ids are the catalogue's in another order, and another seed deals other ids", () => {
    const s = newState(4, seedOf(0))
    expect(s.ids).toHaveLength(CATALOGUE.length)
    expect(new Set(s.ids).size).toBe(CATALOGUE.length)
    expect(s.ids).not.toEqual(newState(4, seedOf(1)).ids)
  })

  it("deals the same game from the same seed and the same options", () => {
    expect(newState(5, seedOf(3), 12)).toEqual(newState(5, seedOf(3), 12))
    expect(handOf(newState(4, seedOf(3)), 0)).not.toEqual(handOf(newState(4, seedOf(4)), 0))
  })
})

describe("the task cards (pp. 8, 15)", () => {
  it("lays the mission's number of task cards, drawn from the 36, with nobody's name on them", () => {
    for (const mission of [1, 4, 10, 24, 47]) {
      const s = newState(4, seedOf(mission), mission)
      expect(s.tasks).toHaveLength([1, 3, 4, 6, 10][[1, 4, 10, 24, 47].indexOf(mission)]!)
      expect(new Set(s.tasks.map((task) => task.card)).size).toBe(s.tasks.length)
      for (const task of s.tasks) {
        expect(TASK_KEYS).toContain(task.card)
        expect(task.owner).toBeNull()
      }
    }
  })

  it("lays the tokens on the first task cards, in the order the mission lists them", () => {
    expect(newState(4, seedOf(0), 15).tasks.map((task) => task.token)).toEqual(["number-1", "number-2", "number-3", "number-4"])
    expect(newState(4, seedOf(0), 28).tasks.map((task) => task.token)).toEqual(["number-1", "omega", null, null, null, null])
    expect(newState(4, seedOf(0), 22).tasks.map((task) => task.token)).toEqual(["arrow-1", "arrow-2", "arrow-3", "arrow-4", null])
  })

  it("lays none in a mission with no task card", () => {
    expect(newState(4, seedOf(0), 9).tasks).toEqual([])
  })
})

describe("the first step", () => {
  it("is JARVIS's seat at two players, the tasks at three to five players, the distress signal in a mission with no task card", () => {
    expect(newState(2).phase).toBe("seat")
    expect(newState(3).phase).toBe("take")
    expect(newState(5).phase).toBe("take")
    expect(newState(4, seedOf(0), 9).phase).toBe("distress")
    expect(phaseOf(newState(4, seedOf(0), 9))).toBe("decide")
  })

  it("is the first attempt, the distress signal not sent, no pass, no communication, no trick", () => {
    const s = newState(4)
    expect([s.attempt, s.distress, s.side, s.trick, s.tricks, s.radio]).toEqual([1, false, null, [], [], [null, null, null, null]])
    expect(viewOf(s, null).attempt).toBe(1)
  })

  it("opens the log with the attempt, and nothing else", () => {
    const { events } = setupStep({ players: players(3), seed: seedOf(1) })
    expect(events.map(({ event }) => event.kind)).toEqual(["attempt"])
  })
})

describe("the table and the option", () => {
  it("seats two to five players, each once (INVALID_PLAYERS)", () => {
    expect(refusal(() => setupGame({ players: players(1) }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [...players(5), { id: "fay", nickname: "FAY" }] }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [...players(2), { id: "ann", nickname: "ANN" }] }))).toBe("INVALID_PLAYERS")
  })

  it("plays mission 1 unless the table asks for another, held to the logbook's 1 to 50", () => {
    const missionOfTable = (options: unknown) => setupGame({ players: players(3), seed: seedOf(0), options }).options[MISSION]
    expect(missionOfTable(undefined)).toBe(1)
    expect(missionOfTable({})).toBe(1)
    expect(missionOfTable({ [MISSION]: 37 })).toBe(37)
    expect(missionOfTable({ [MISSION]: 0 })).toBe(1)
    expect(missionOfTable({ [MISSION]: 77 })).toBe(50)
    expect(missionOfTable({ [MISSION]: "7" })).toBe(1)
    expect(viewOf(newState(3, seedOf(0), 37), null).mission).toBe(37)
  })
})
