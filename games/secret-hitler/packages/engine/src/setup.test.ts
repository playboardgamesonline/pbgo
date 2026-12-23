import { setupOf } from "@pbgo/engine-kit"
import { describe, expect, it, vi } from "vitest"
import { rolesAt } from "./catalogue"
import { GAME } from "./game"
import { newState, nightOf, parties, players, problems, rolesOf, seedOf } from "./test-utils"

describe("setting a game up (rules spec, Setup)", () => {
  it("deals the roles of the table, one per player (p. 2)", () => {
    for (let n = 5; n <= 10; n++) {
      const s = newState(n, seedOf(n))
      const roles = rolesOf(s)
      expect(roles).toHaveLength(n)
      const want = rolesAt(n)
      for (const role of ["liberal", "fascist", "hitler"] as const) expect(roles.filter((r) => r === role)).toHaveLength(want[role])
      expect(problems(s)).toEqual([])
    }
  })

  it("shuffles the 17 Policies into the deck; the discard and the tracks are empty, the tracker at 0 (p. 2)", () => {
    const s = newState(6)
    expect(s.deck).toHaveLength(17)
    expect(parties(s, s.deck).filter((p) => p === "liberal")).toHaveLength(6)
    expect([s.discard, s.liberal, s.fascist, s.hand]).toEqual([[], [], [], []])
    expect(s.tracker).toBe(0)
  })

  it("draws the first Presidential Candidate at random, who nominates first: the placard does not move on (p. 3, open point)", () => {
    const firsts = new Set<number>()
    for (let i = 0; i < 40; i++) {
      const s = newState(7, seedOf(i))
      expect(s.phase).toBe("nominate")
      expect(s.rotation).toBe(s.president)
      expect(GAME.waitingFor!(s)).toEqual([s.seats[s.president]])
      firsts.add(s.president)
    }
    expect(firsts.size).toBeGreaterThan(4)
  })

  it("deals the same game from the same seed, and another from another", () => {
    expect(newState(8, seedOf(3))).toEqual(newState(8, seedOf(3)))
    expect(newState(8, seedOf(3))).not.toEqual(newState(8, seedOf(4)))
  })

  it("never draws from Math.random once a seed is given", () => {
    const spy = vi.spyOn(Math, "random")
    newState(9, seedOf(2))
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it("refuses a table it cannot play", () => {
    for (const table of [players(4), [...players(10), { id: "zed", nickname: "Z" }], [...players(4), { id: "ana", nickname: "again" }], [...players(4), { id: "", nickname: "?" }]]) {
      expect(() => GAME.setup({ players: table, options: {}, seed: 1 })).toThrow(expect.objectContaining({ code: "INVALID_PLAYERS" }))
    }
  })

  it("tells each player their role and what the night shows them, and nobody else (p. 3)", () => {
    for (const n of [5, 6, 7, 10]) {
      const table = { players: players(n), options: {}, seed: seedOf(n) }
      const { state, events } = setupOf(GAME, table)
      const roles = events.filter((e) => e.event.kind === "role")
      expect(roles).toHaveLength(n)
      roles.forEach((entry, seat) => {
        const player = state.seats[seat]!
        expect(entry.to).toEqual([player])
        expect(entry.masked).toEqual({ kind: "role", player })
        const event = entry.event as { role: { id: number }; knows: { player: string }[] }
        expect(event.role.id).toBe(state.roles[seat])
        expect(event.knows.map((k) => k.player)).toEqual(nightOf(state, seat).map((i) => state.seats[i]))
      })
      expect(events.at(-1)?.event).toEqual({ kind: "candidate", president: state.seats[state.president], special: false })
    }
  })
})
