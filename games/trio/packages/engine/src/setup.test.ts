import { describe, expect, it, vi } from "vitest"
import { CATALOGUE, dealOf } from "./catalogue"
import { SPICY } from "./options"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import { handNumbers, middleNumbers, newState, players, problems, refusal, seedOf, turnOf } from "./test-utils"

describe("setting up a game (leaflet p. 2)", () => {
  it("seats 3 to 6 players and refuses any other table with INVALID_PLAYERS", () => {
    expect([MIN_PLAYERS, MAX_PLAYERS]).toEqual([3, 6])
    expect(refusal(() => setupGame({ players: players(2) }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [...players(6), { id: "gus", nickname: "GUS" }] }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [...players(2), { id: "ana", nickname: "Twin" }] }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [{ id: "", nickname: "Nobody" }, ...players(2)] }))).toBe("INVALID_PLAYERS")
  })

  for (const n of [3, 4, 5, 6]) {
    it(`deals ${dealOf(n).hand} cards to each of ${n} players and ${dealOf(n).middle} to the middle, every card in play`, () => {
      const state = newState(n)
      expect(state.hands.map((hand) => hand.length)).toEqual(Array.from({ length: n }, () => dealOf(n).hand))
      expect(state.middle).toHaveLength(dealOf(n).middle)
      expect(state.middle.every((id) => id !== null)).toBe(true)
      expect(problems(state)).toEqual([])
    })
  }

  it("sorts each hand from its lowest number to its highest, without showing it", () => {
    for (let i = 0; i < 20; i++) {
      const state = newState(3 + (i % 4), seedOf(i))
      for (const id of state.seats) {
        const numbers = handNumbers(state, id)
        expect(numbers).toEqual([...numbers].sort((a, b) => a - b))
      }
    }
  })

  it("lays the middle face down, one card a place, and puts nothing on show and no trio in front of anybody", () => {
    const state = newState(4)
    expect(middleNumbers(state).every((number) => number !== null)).toBe(true)
    expect(state.shown).toEqual([])
    expect(state.won).toEqual([[], [], [], []])
  })

  it("draws the first player from the seed among the seats, and every seed may give any of them (open point 1)", () => {
    const firsts = new Set(Array.from({ length: 40 }, (_, i) => turnOf(newState(4, seedOf(i)))))
    expect(firsts).toEqual(new Set(["ana", "bob", "cleo", "dan"]))
  })

  it("opens the log with who plays first", () => {
    const { state, events } = setupStep({ players: players(3), seed: seedOf(3) })
    expect(events).toEqual([{ event: { kind: "start", first: turnOf(state) } }])
  })

  it("deals the same game for the same seed and calls no Math.random once a seed is given", () => {
    const random = vi.spyOn(Math, "random")
    expect(setupGame({ players: players(5), seed: 42 })).toEqual(setupGame({ players: players(5), seed: 42 }))
    expect(random).not.toHaveBeenCalled()
    random.mockRestore()
  })

  it("deals other cards and other ids for another seed, both halves of it counting", () => {
    const one = newState(3, seedOf(1))
    const two = newState(3, seedOf(2))
    expect(one.ids).not.toEqual(two.ids)
    expect(handNumbers(one, "ana")).not.toEqual(handNumbers(two, "ana"))
  })

  it("gives the 36 cards 36 different ids that say nothing of their numbers", () => {
    const state = newState(6)
    expect(new Set(state.ids).size).toBe(CATALOGUE.length)
    expect([...state.ids].sort((a, b) => a - b)).not.toEqual(state.ids)
  })

  it("plays the Simple mode unless the table chose the Spicy one (open point 2)", () => {
    expect(setupGame({ players: players(3), seed: 1 }).options).toEqual({ [SPICY]: false })
    expect(setupGame({ players: players(3), seed: 1, options: { [SPICY]: true } }).options).toEqual({ [SPICY]: true })
    expect(setupGame({ players: players(3), seed: 1, options: { [SPICY]: "yes", other: 3 } }).options).toEqual({ [SPICY]: false })
  })
})
