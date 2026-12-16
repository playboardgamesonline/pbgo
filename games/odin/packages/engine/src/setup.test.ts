import { keyOfId } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { CARDS, CATALOGUE, COLORS, NUMBER_CARDS } from "./catalogue"
import { GAME } from "./game"
import { colorsOut } from "./machine"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import { newState, players, problems, refusal, seedOf, viewOf, waiting } from "./test-utils"

// Rulebook, p. 1: Setup. Shuffle all the cards, deal 9 face down to each player, set the remaining cards aside, choose a first player at random; at two players, two
// colours are taken out of the game (the 2 player variant, which the owner chose to follow, the two colours drawn at random).

/** The cards set aside at the deal, by number of players: what is left of the cards in play once nine are dealt to each (the table of the spec). */
const ASIDE: Record<number, number> = { 2: 18, 3: 27, 4: 18, 5: 9, 6: 0 }

describe("setting a game up, at every table size", () => {
  for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
    it(`deals ${n} players nine cards each and sets ${ASIDE[n]} aside face down (p. 1)`, () => {
      const state = newState(n, seedOf(n))
      expect(state.seats).toHaveLength(n)
      for (const [seat, hand] of state.hands.entries()) expect(hand, `seat ${seat}`).toHaveLength(9)
      expect(state.aside).toHaveLength(ASIDE[n]!)
      expect(state.middle).toEqual([])
      expect(state.discard).toEqual([])
      expect(state.passes).toBe(0)
      expect(state.scores).toEqual([])
      expect(problems(state)).toEqual([])
    })
  }

  it("seats 2 to 6 players (p. 1)", () => {
    expect([MIN_PLAYERS, MAX_PLAYERS]).toEqual([2, 6])
    expect([GAME.minPlayers, GAME.maxPlayers]).toEqual([2, 6])
  })

  it("puts every one of the 54 cards in play at three players and more: in a hand or set aside", () => {
    for (let n = 3; n <= MAX_PLAYERS; n++) {
      const state = newState(n, seedOf(n + 20))
      const placed = [...state.hands.flat(), ...state.aside]
      expect(new Set(placed).size, `${n} players`).toBe(54)
      expect(placed.map((id) => keyOfId(state.ids, CATALOGUE, id)).sort()).toEqual([...NUMBER_CARDS].sort())
      expect(colorsOut(state)).toEqual([])
    }
  })

  it("takes two colours out of the game at two players: 36 cards of the four others are in play, 18 set aside (the 2 player variant, p. 1)", () => {
    for (let i = 0; i < 20; i++) {
      const state = newState(2, seedOf(i))
      const out = colorsOut(state)
      expect(out, `seed ${i}`).toHaveLength(2)
      const placed = [...state.hands.flat(), ...state.aside]
      expect(placed).toHaveLength(36)
      for (const id of placed) expect(out).not.toContain(CARDS[keyOfId(state.ids, CATALOGUE, id)].color)
      expect(problems(state)).toEqual([])
    }
  })

  it("draws the two colours at random: any colour can be out (the reading validated for the 2 player variant)", () => {
    const seen = new Set(Array.from({ length: 60 }, (_, i) => colorsOut(newState(2, seedOf(i)))).flat())
    expect([...seen].sort()).toEqual([...COLORS].sort())
  })

  it("says which two colours are out, to everybody: in the view and first in the log", () => {
    const opened = setupStep({ players: players(2), seed: seedOf(3) })
    const out = colorsOut(opened.state)
    expect(opened.events[0]).toEqual({ event: { kind: "out", colors: out } })
    for (const viewer of ["ana", "bob", null]) expect(viewOf(opened.state, viewer).out).toEqual(out)
    expect(setupStep({ players: players(3), seed: seedOf(3) }).events.map(({ event }) => event.kind)).toEqual(["deal"])
  })

  it("opens the log with the first deal, its starter and the cards set aside", () => {
    const opened = setupStep({ players: players(4), seed: seedOf(5) })
    expect(opened.events.at(-1)).toEqual({ event: { kind: "deal", number: 1, starter: opened.state.seats[opened.state.starter], aside: 18 } })
  })

  it("draws the first player at random, any of the seats (p. 1), who starts the first round", () => {
    const firsts = new Set(Array.from({ length: 60 }, (_, i) => newState(5, seedOf(i)).starter))
    expect([...firsts].sort()).toEqual([0, 1, 2, 3, 4])
    for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
      const state = newState(n, seedOf(n))
      expect(state.turn).toBe(state.starter)
      expect(waiting(state)).toEqual([state.seats[state.starter]])
    }
  })

  it("is the same game for the same seed, and another game for another", () => {
    expect(newState(4, seedOf(3))).toEqual(newState(4, seedOf(3)))
    expect(newState(4, seedOf(3))).not.toEqual(newState(4, seedOf(4)))
  })

  it("gives the cards opaque ids that do not depend on the shuffle: another seed, other ids", () => {
    expect(newState(3, seedOf(1)).ids).not.toEqual(newState(3, seedOf(2)).ids)
    expect(new Set(newState(3, seedOf(1)).ids).size).toBe(CATALOGUE.length)
  })

  it("does not read Math.random once it has a seed", () => {
    const real = Math.random
    Math.random = () => {
      throw new Error("Math.random was called")
    }
    try {
      for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) expect(() => newState(n, seedOf(n))).not.toThrow()
    } finally {
      Math.random = real
    }
  })

  it("draws its own seed when it is given none", () => {
    expect(problems(setupGame({ players: players(3) }))).toEqual([])
  })

  it("refuses a table it cannot play: too few, too many, an empty id, the same id twice", () => {
    expect(refusal(() => setupGame({ players: players(1), seed: 1 }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [...players(6), { id: "gus", nickname: "GUS" }], seed: 1 }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [{ id: "", nickname: "X" }, ...players(2)], seed: 1 }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [...players(2), { id: "ana", nickname: "Twin" }], seed: 1 }))).toBe("INVALID_PLAYERS")
  })

  it("keeps the ids of the table and no nickname", () => {
    const state = newState(4, seedOf(2))
    expect(state.seats).toEqual(["ana", "bob", "cleo", "dan"])
    expect(JSON.stringify(state)).not.toMatch(/ANA|BOB|CLEO|DAN/)
  })
})
