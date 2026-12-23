import { describe, expect, it } from "vitest"
import { FASCIST_TRACKS, MAX_PLAYERS, MIN_PLAYERS, POLICY_CARDS, ROLE_CARDS, partyOf, powerAt, roleCardsAt, rolesAt, trackOf } from "./catalogue"

describe("the box (rules spec, Components)", () => {
  it("holds 6 Liberal and 11 Fascist Policies (p. 2)", () => {
    expect(POLICY_CARDS.filter((p) => p === "liberal")).toHaveLength(6)
    expect(POLICY_CARDS.filter((p) => p === "fascist")).toHaveLength(11)
  })

  it("holds 6 Liberal, 3 Fascist and 1 Hitler role cards, the split of a table of ten (p. 2)", () => {
    expect(ROLE_CARDS.filter((r) => r === "liberal")).toHaveLength(6)
    expect(ROLE_CARDS.filter((r) => r === "fascist")).toHaveLength(3)
    expect(ROLE_CARDS.filter((r) => r === "hitler")).toHaveLength(1)
  })

  it("puts Hitler on the Fascist team: his Party Membership says Fascist (p. 2)", () => {
    expect(partyOf("liberal")).toBe("liberal")
    expect(partyOf("fascist")).toBe("fascist")
    expect(partyOf("hitler")).toBe("fascist")
  })
})

describe("the roles of a table (p. 2)", () => {
  const table: Record<number, [number, number]> = { 5: [3, 1], 6: [4, 1], 7: [4, 2], 8: [5, 2], 9: [5, 3], 10: [6, 3] }
  for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
    it(`deals ${table[n]![0]} Liberals, ${table[n]![1]} Fascists and Hitler at ${n}`, () => {
      expect(rolesAt(n)).toEqual({ liberal: table[n]![0], fascist: table[n]![1], hitler: 1 })
      const cards = roleCardsAt(n).map((i) => ROLE_CARDS[i])
      expect(cards).toHaveLength(n)
      expect(new Set(roleCardsAt(n)).size).toBe(n)
      expect(cards.filter((r) => r === "hitler")).toHaveLength(1)
    })
  }

  it("refuses a table outside 5 to 10 as a bug", () => {
    expect(() => rolesAt(4)).toThrow(RangeError)
    expect(() => rolesAt(11)).toThrow(RangeError)
  })
})

describe("the Fascist tracks (open point: the publisher's print-and-play boards)", () => {
  it("uses the track of the table's range (p. 2)", () => {
    expect([5, 6, 7, 8, 9, 10].map(trackOf)).toEqual(["small", "small", "medium", "medium", "large", "large"])
  })

  it("grants the powers space by space", () => {
    expect([1, 2, 3, 4, 5, 6].map((k) => powerAt(5, k))).toEqual([null, null, "peek", "execution", "execution", null])
    expect([1, 2, 3, 4, 5, 6].map((k) => powerAt(7, k))).toEqual([null, "investigate", "specialElection", "execution", "execution", null])
    expect([1, 2, 3, 4, 5, 6].map((k) => powerAt(10, k))).toEqual(["investigate", "investigate", "specialElection", "execution", "execution", null])
  })

  it("has five spaces with a power or none on every track: the sixth wins", () => {
    for (const powers of Object.values(FASCIST_TRACKS)) expect(powers).toHaveLength(5)
  })
})
