import { cardOf } from "@pbgo/engine-kit"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CARDS, CATALOGUE, STAR, cardsInPlay } from "./catalogue"
import { GAME } from "./game"
import { setupGame, setupStep } from "./setup"
import { keyOf, newState, players, problems, refusal, seedOf } from "./test-utils"

afterEach(() => {
  vi.restoreAllMocks()
})

describe("a table (p. 1: 2 to 5 players)", () => {
  it("seats 2 to 5 different players and refuses any other table with INVALID_PLAYERS", () => {
    for (const n of [2, 3, 4, 5]) expect(() => setupGame({ players: players(n), seed: 1 })).not.toThrow()
    expect(refusal(() => setupGame({ players: players(1), seed: 1 }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [...players(5), { id: "fay", nickname: "FAY" }], seed: 1 }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [{ id: "ana", nickname: "A" }, { id: "ana", nickname: "B" }], seed: 1 }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [{ id: "", nickname: "A" }, { id: "bob", nickname: "B" }], seed: 1 }))).toBe("INVALID_PLAYERS")
  })

  it("keeps the players in the order they sat, clockwise", () => {
    expect(newState(4).seats).toEqual(["ana", "bob", "cleo", "dan"])
  })
})

describe("the deal of round 1 (pp. 1–2)", () => {
  it("deals every card of the table, 13, 10, 9 or 8 to each player, and nothing else", () => {
    for (const [n, size] of [
      [2, 13],
      [3, 10],
      [4, 9],
      [5, 8],
    ] as const) {
      const state = newState(n)
      expect(state.hands.map((hand) => hand.length), `${n} players`).toEqual(Array(n).fill(size))
      const dealt = state.hands.flat().map((id) => cardOf(state.ids, id))
      expect([...dealt].sort((a, b) => a - b), `${n} players`).toEqual(cardsInPlay(n))
      expect(problems(state), `${n} players`).toEqual([])
    }
  })

  it("takes out of the game the cards whose setup symbol the number of players names, for good", () => {
    const symbols = (n: number) => new Set(newState(n).hands.flat().map((id) => CARDS[keyOf(newState(n), id)].setup))
    expect([...symbols(5)].sort()).toEqual(["d2", "d4", "d5", "none"])
    expect([...symbols(4)].sort()).toEqual(["d2", "d4", "none"])
    expect([...symbols(3)].sort()).toEqual(["d2", "none"])
    expect([...symbols(2)].sort()).toEqual(["none"])
  })

  it("deals each card either way up at random, and a player keeps it so (the reading validated for the deal)", () => {
    let turned = 0
    let cards = 0
    for (let i = 0; i < 40; i++) {
      const state = newState(5, seedOf(i))
      for (const id of state.hands.flat()) {
        cards++
        if (state.turned[cardOf(state.ids, id)]) turned++
      }
    }
    // 1600 cards dealt: about half of them turned, never all one way
    expect(turned / cards).toBeGreaterThan(0.45)
    expect(turned / cards).toBeLessThan(0.55)
  })

  it("lays no set, discards nothing, gives no token and starts round 1", () => {
    for (const n of [2, 3, 4, 5]) {
      const state = newState(n)
      expect(state.areas.flat().every((set) => set.length === 0)).toBe(true)
      expect(state.areas.every((areas) => areas.length === (n === 2 ? 2 : 1))).toBe(true)
      expect(state.discard).toEqual([])
      expect(state.finishers).toEqual([])
      expect(state.won).toEqual(Array(n).fill(0))
      expect(state.round).toBe(1)
    }
  })

  it("gives the first turn to the player who holds the star card (p. 1), at two players for their Play Area 2 alone (p. 2)", () => {
    for (let i = 0; i < 12; i++) {
      for (const n of [2, 3, 4, 5]) {
        const state = newState(n, seedOf(i))
        const star = state.ids[CATALOGUE.indexOf(STAR)]!
        expect(state.hands[state.turn.seat], `${n} players, seed ${i}`).toContain(star)
        expect(state.turn.area).toBe(n === 2 ? 1 : 0)
        expect(GAME.waitingFor!(state)).toEqual([state.seats[state.turn.seat]])
      }
    }
  })

  it("opens the log with the round and the player who begins, and says nothing of a hand", () => {
    const { state, events } = setupStep({ players: players(3), seed: seedOf(2) })
    expect(events).toEqual([{ event: { kind: "round", number: 1, first: state.seats[state.turn.seat] } }])
  })
})

describe("the seed", () => {
  it("deals the same game for the same seed, and another one for another seed", () => {
    expect(newState(4, seedOf(3))).toEqual(newState(4, seedOf(3)))
    expect(newState(4, seedOf(3)).hands).not.toEqual(newState(4, seedOf(4)).hands)
  })

  it("never calls Math.random or the clock once a seed is given", () => {
    const random = vi.spyOn(Math, "random")
    const now = vi.spyOn(Date, "now")
    newState(5, seedOf(5))
    expect(random).not.toHaveBeenCalled()
    expect(now).not.toHaveBeenCalled()
  })

  it("issues the ids from a stream of their own: the same deal with other ids is another seed's high half", () => {
    const a = newState(3, 2 ** 32 + 7)
    const b = newState(3, 2 * 2 ** 32 + 7)
    expect(a.ids).not.toEqual(b.ids)
    // the low 32 bits deal: the same cards in the same hands, the same ways up
    expect(a.hands.map((hand) => hand.map((id) => cardOf(a.ids, id)))).toEqual(b.hands.map((hand) => hand.map((id) => cardOf(b.ids, id))))
    expect(a.turned).toEqual(b.turned)
  })
})
