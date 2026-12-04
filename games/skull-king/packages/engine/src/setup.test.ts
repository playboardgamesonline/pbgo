import { afterEach, describe, expect, it, vi } from "vitest"
import { CATALOGUE } from "./catalogue"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import { names, players, refusal, seedOf, waiting } from "./test-utils"

afterEach(() => vi.restoreAllMocks())

describe("the table (the box: 2 to 8 players)", () => {
  it(`seats ${MIN_PLAYERS} to ${MAX_PLAYERS} players and refuses any other table with INVALID_PLAYERS`, () => {
    for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) expect(setupGame({ players: players(n), seed: 1 }).seats).toHaveLength(n)
    expect(refusal(() => setupGame({ players: players(MIN_PLAYERS - 1), seed: 1 }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [...players(MAX_PLAYERS), { id: "ivy", nickname: "IVY" }], seed: 1 }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [...players(2), { id: "ann", nickname: "TWIN" }], seed: 1 }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [{ id: "", nickname: "X" }, ...players(3).slice(1)], seed: 1 }))).toBe("INVALID_PLAYERS")
  })

  it("keeps the players in the order they sit, and no nickname", () => {
    const s = setupGame({ players: players(4), seed: 1 })
    expect(s.seats).toEqual(["ann", "bob", "cid", "dee"])
    expect(JSON.stringify(s)).not.toContain("ANN")
  })
})

describe("round 1 (pp. 4–5)", () => {
  it("deals one card to each player from the 70 shuffled, and leaves the rest face down", () => {
    for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
      const s = setupGame({ players: players(n), seed: seedOf(n) })
      const ghost = n === 2 ? 1 : 0
      expect(s.round).toBe(1)
      expect(s.hands.map((hand) => hand.length)).toEqual(Array.from({ length: n }, () => 1))
      expect(s.ghost).toHaveLength(ghost)
      expect(s.deck).toHaveLength(CATALOGUE.length - n - ghost)
      expect(new Set([...s.hands.flat(), ...s.ghost, ...s.deck]).size).toBe(70)
      expect(s.trick).toEqual([])
      expect(s.taken).toEqual([])
      expect(s.sheet).toEqual([])
    }
  })

  it("opens the bids: every player is waited for, in seat order", () => {
    const s = setupGame({ players: players(5), seed: 3 })
    expect(waiting(s)).toEqual(["ann", "bob", "cid", "dee", "eve"])
    expect(Object.values(s.bids).every((bid) => bid === null)).toBe(true)
  })

  it("draws the first dealer at random (reading 1): the player on their left leads the first trick", () => {
    const dealers = new Set(Array.from({ length: 40 }, (_, i) => setupGame({ players: players(4), seed: seedOf(i) }).dealer))
    expect(dealers).toEqual(new Set([0, 1, 2, 3]))
    const opened = setupStep({ players: players(4), seed: 5 })
    const { dealer } = opened.state
    expect(opened.events.map((entry) => entry.event)).toEqual([{ kind: "round", number: 1, dealer: opened.state.seats[dealer]!, leader: opened.state.seats[(dealer + 1) % 4]!, cards: 1 }])
  })
})

describe("the seed", () => {
  it("deals the same game from the same seed, and another one from another seed", () => {
    expect(setupGame({ players: players(4), seed: 42 })).toEqual(setupGame({ players: players(4), seed: 42 }))
    const deals = new Set(Array.from({ length: 10 }, (_, i) => JSON.stringify(names(setupGame({ players: players(4), seed: seedOf(i) }), setupGame({ players: players(4), seed: seedOf(i) }).hands.flat()))))
    expect(deals.size).toBeGreaterThan(5)
  })

  it("draws nothing from Math.random once a seed is given", () => {
    const spy = vi.spyOn(Math, "random")
    setupGame({ players: players(6), seed: 9 })
    expect(spy).not.toHaveBeenCalled()
  })

  it("shuffles with the low bits of the seed and issues the ids from the high bits: the same deal under other ids", () => {
    const a = setupGame({ players: players(3), seed: 1 * 2 ** 32 + 77 })
    const b = setupGame({ players: players(3), seed: 2 * 2 ** 32 + 77 })
    expect(names(a, a.hands.flat())).toEqual(names(b, b.hands.flat()))
    expect(a.ids).not.toEqual(b.ids)
  })
})
