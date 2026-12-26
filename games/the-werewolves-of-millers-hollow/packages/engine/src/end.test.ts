import { describe, expect, it } from "vitest"
import { winnerOf } from "./machine"
import { results } from "./results"
import type { RoleKey } from "./roles"
import { rigged } from "./test-utils"
import type { State } from "./types"

const TABLE: RoleKey[] = ["werewolf", "werewolf", "seer", "hunter", "witch", "villager", "villager", "villager"]
const withAlive = (s: State, alive: number[]): State => ({ ...s, alive: s.seats.map((_, seat) => alive.includes(seat)) })
const over = (s: State): State => ({ ...s, phase: "over", winner: winnerOf(s), timer: null })

describe("the end (p. 18)", () => {
  it("goes on while both sides are alive", () => {
    expect(winnerOf(rigged(TABLE))).toBeNull()
  })

  it("is the Villagers' when every Werewolf is dead, the dead Villagers winning too", () => {
    const s = over(withAlive(rigged(TABLE), [2, 5]))
    expect(s.winner).toBe("villagers")
    expect(results(s)!.winners).toEqual([2, 3, 4, 5, 6, 7].map((seat) => s.seats[seat]))
  })

  it("is the Werewolves' when the last Villager dies", () => {
    const s = over(withAlive(rigged(TABLE), [1]))
    expect(s.winner).toBe("werewolves")
    expect(results(s)!.winners).toEqual([s.seats[0], s.seats[1]])
    expect(results(s)!.players.find((player) => player.playerId === s.seats[0])!.rank).toBe(1)
    expect(results(s)!.players.find((player) => player.playerId === s.seats[2])!.rank).toBe(3)
  })

  it("is the lovers' when a Werewolf and a Villager in love are the last two, and they win alone", () => {
    const s = over(withAlive({ ...rigged(TABLE), lovers: [0, 5] }, [0, 5]))
    expect(s.winner).toBe("lovers")
    expect(results(s)!.winners).toEqual([s.seats[0], s.seats[5]])
  })

  it("leaves a pair of the two sides out of their side's win", () => {
    const s = over(withAlive({ ...rigged(TABLE), lovers: [1, 5] }, [2, 3]))
    expect(s.winner).toBe("villagers")
    expect(results(s)!.winners).not.toContain(s.seats[5])
  })

  it("goes on while a pair of the two sides is alive with others", () => {
    expect(winnerOf(withAlive({ ...rigged(TABLE), lovers: [0, 5] }, [0, 5, 6]))).toBeNull()
  })

  it("has no winner when nobody is left", () => {
    const s = over(withAlive(rigged(TABLE), []))
    expect(s.winner).toBe("nobody")
    expect(results(s)!.winners).toEqual([])
  })
})
