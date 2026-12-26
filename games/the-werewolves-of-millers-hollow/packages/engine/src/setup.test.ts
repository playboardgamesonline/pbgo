import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { ROLE_KEYS, deckFor, wolvesFor } from "./roles"
import { setupGame } from "./setup"
import { players, seedOf } from "./test-utils"

const roleCounts = (roles: readonly string[]) => Object.fromEntries(ROLE_KEYS.flatMap((key) => {
  const count = roles.filter((role) => role === key).length
  return count > 0 ? [[key, count]] : []
}))

describe("the deck (pp. 9–10)", () => {
  it("has the Werewolves of the chart: 2 up to 11 players, 3 from 12", () => {
    expect([8, 9, 10, 11, 12, 17, 18].map(wolvesFor)).toEqual([2, 2, 2, 2, 3, 3, 4])
  })

  it("is the basic mix with every special character off", () => {
    const deck = deckFor(8, { thief: false, cupid: false, littleGirl: false, witch: false, hunter: false })
    expect(roleCounts(deck)).toMatchObject({ werewolf: 2, seer: 1, villager: 5 })
    expect(deck).toHaveLength(8)
  })

  it("adds the special characters in place of Simple Villagers, and two Simple Villagers more with the Thief", () => {
    const deck = deckFor(12, { thief: true, cupid: true, littleGirl: true, witch: true, hunter: true })
    expect(roleCounts(deck)).toEqual({ werewolf: 3, villager: 5, seer: 1, hunter: 1, witch: 1, cupid: 1, littleGirl: 1, thief: 1 })
    expect(deck).toHaveLength(14)
  })
})

describe("a new game", () => {
  it("deals one card per player and, with the Thief, two to the middle", () => {
    const s = setupGame({ players: players(9), options: {}, seed: seedOf(3) })
    expect(s.held).toHaveLength(9)
    expect(s.middle).toHaveLength(2)
    expect(new Set([...s.held, ...s.middle]).size).toBe(11)
    expect(s.alive.every(Boolean)).toBe(true)
  })

  it("starts the first night with the setup round, the Thief first", () => {
    const s = setupGame({ players: players(8), options: {}, seed: seedOf(1) })
    expect(s.night).toBe(1)
    expect(s.phase).toBe("thief")
    expect(s.timer).toBeNull()
  })

  it("starts with the Seer when the table plays without the Thief and Cupid", () => {
    expect(setupGame({ players: players(8), options: { thief: false, cupid: false }, seed: seedOf(1) }).phase).toBe("seer")
  })

  it("starts the clock when the game goes live", () => {
    const s = GAME.begin!(setupGame({ players: players(8), options: {}, seed: seedOf(1) }), 5_000)
    expect(s.timer?.endsAt).toBeGreaterThan(5_000)
  })

  it("refuses fewer than 8 or more than 12 players", () => {
    expect(() => setupGame({ players: players(7), options: {} })).toThrow()
    expect(() => setupGame({ players: [...players(12), { id: "zed", nickname: "ZED" }], options: {} })).toThrow()
  })
})
