import { describe, expect, it } from "vitest"
import {
  FACES,
  MAX_PLAYERS,
  MIN_PLAYERS,
  ROLE_CARDS,
  ROUNDS,
  TEAM_KEYS,
  WIRE_CARDS,
  WIRE_KEYS,
  WIRES,
  WIRES_PER_PLAYER,
  roleCardsOf,
  rolesAt,
  setAsideAt,
  wiresAt,
  wiresInPlay,
} from "./catalogue"

// The box as data (rulebook, p. 3) and what a table takes of it (pp. 8-9). The tables of the booklet are written again here, as the booklet prints them, and compared with the engine's.

const TABLES = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i)

describe("the box (p. 3)", () => {
  it("holds 8 role cards: 5 of the Sherlock team, faces 1 to 5, and 3 of the Moriarty team, faces 1 to 3", () => {
    expect(ROLE_CARDS).toHaveLength(8)
    expect(TEAM_KEYS).toEqual(["sherlock", "moriarty"])
    expect(FACES).toEqual({ sherlock: 5, moriarty: 3 })
    expect(ROLE_CARDS.map(({ team, face }) => `${team}-${face}`)).toEqual(["sherlock-1", "sherlock-2", "sherlock-3", "sherlock-4", "sherlock-5", "moriarty-1", "moriarty-2", "moriarty-3"])
    expect(roleCardsOf("sherlock")).toEqual([0, 1, 2, 3, 4])
    expect(roleCardsOf("moriarty")).toEqual([5, 6, 7])
  })

  it("holds 40 wire cards: 31 safe wires, 8 defusing wires and the bomb, in the order of the rulebook", () => {
    expect(WIRE_KEYS).toEqual(["safe", "defusing", "bomb"])
    expect(WIRES).toEqual({ safe: 31, defusing: 8, bomb: 1 })
    expect(WIRE_CARDS).toHaveLength(40)
    for (const kind of WIRE_KEYS) expect(WIRE_CARDS.filter((card) => card === kind), kind).toHaveLength(WIRES[kind])
    // kind by kind: a card is its index, and the cards of a kind are next to each other
    expect([...WIRE_CARDS]).toEqual([...WIRE_CARDS].sort((a, b) => WIRE_KEYS.indexOf(a) - WIRE_KEYS.indexOf(b)))
  })
})

describe("the role cards a table prepares (p. 8)", () => {
  // The table of p. 8, rows as printed: 4* - 5, 6, 7* - 8 (an asterisk: one card is not dealt)
  const PRINTED = { 4: [3, 2], 5: [3, 2], 6: [4, 2], 7: [5, 3], 8: [5, 3] } as Record<number, [number, number]>

  it.each(TABLES)("at %i players are the booklet's, by team", (n) => {
    expect(rolesAt(n)).toEqual({ sherlock: PRINTED[n]![0], moriarty: PRINTED[n]![1] })
  })

  it("set one card aside at 4 and 7 players, and none at 5, 6 and 8: the remark of p. 8", () => {
    expect(TABLES.map(setAsideAt)).toEqual([1, 0, 0, 1, 0])
  })

  it("never ask for more cards of a team than the box holds", () => {
    for (const n of TABLES) for (const team of TEAM_KEYS) expect(rolesAt(n)[team], `${n} players, ${team}`).toBeLessThanOrEqual(FACES[team])
  })

  it("leave both teams a member at every table, whatever card is set aside", () => {
    for (const n of TABLES) for (const team of TEAM_KEYS) expect(rolesAt(n)[team] - setAsideAt(n), `${n} players, ${team}`).toBeGreaterThanOrEqual(1)
  })

  it("know no table outside 4 to 8 players: that is a bug of the game, since setup refuses such a table first", () => {
    expect(() => rolesAt(3)).toThrow(RangeError)
    expect(() => rolesAt(9)).toThrow(RangeError)
    expect(() => wiresAt(9)).toThrow(RangeError)
  })
})

describe("the wire cards a table uses (p. 9)", () => {
  // The table of p. 9 as printed: safe wires, defusing wires, bomb
  const PRINTED = { 4: [15, 4, 1], 5: [19, 5, 1], 6: [23, 6, 1], 7: [27, 7, 1], 8: [31, 8, 1] } as Record<number, [number, number, number]>

  it.each(TABLES)("at %i players are the booklet's, by kind", (n) => {
    const [safe, defusing, bomb] = PRINTED[n]!
    expect(wiresAt(n)).toEqual({ safe, defusing, bomb })
  })

  it("are as many defusing wires as players, the one bomb, and five wire cards for each player", () => {
    for (const n of TABLES) {
      const counts = wiresAt(n)
      expect(counts.defusing, `${n} players`).toBe(n)
      expect(counts.bomb, `${n} players`).toBe(1)
      expect(counts.safe + counts.defusing + counts.bomb, `${n} players`).toBe(WIRES_PER_PLAYER * n)
    }
  })

  it("are dealt from the box: the first cards of each kind, never more than the box holds", () => {
    for (const n of TABLES) {
      const cards = wiresInPlay(n)
      expect(new Set(cards).size, `${n} players`).toBe(cards.length)
      expect(cards.length).toBe(WIRES_PER_PLAYER * n)
      for (const kind of WIRE_KEYS) expect(cards.filter((card) => WIRE_CARDS[card] === kind), `${n} players, ${kind}`).toHaveLength(wiresAt(n)[kind])
    }
    // at 8 players the whole box is dealt
    expect(wiresInPlay(8).sort((a, b) => a - b)).toEqual(WIRE_CARDS.map((_, index) => index))
  })
})

describe("the length of a game", () => {
  it("is four rounds at the most (p. 10), the first dealing five wire cards to each player (p. 9) and each new round one fewer (p. 11)", () => {
    expect(ROUNDS).toBe(4)
    expect(WIRES_PER_PLAYER).toBe(5)
    // the last round still deals two wire cards to each player
    expect(WIRES_PER_PLAYER - (ROUNDS - 1)).toBe(2)
  })
})
