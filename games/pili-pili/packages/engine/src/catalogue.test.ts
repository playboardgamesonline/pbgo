import { describe, expect, it } from "vitest"
import { CARD_KEYS, CATALOGUE, JOKER, numberOf } from "./catalogue"
import { MISSIONS, MISSION_KEYS, type MissionKind } from "./missions"
import { MAX_PLAYERS } from "./setup"

// The box (rules spec, Components) and the two tables of the Mission cards (Standard missions, Expert missions): what the engine holds, checked against the spec card by card.

describe("the cards", () => {
  it("are the 55 numbered cards and the Joker, one of each (p. 4)", () => {
    expect(CATALOGUE).toHaveLength(56)
    expect(new Set(CATALOGUE).size).toBe(56)
    expect(CARD_KEYS.slice(0, 3)).toEqual(["n-1", "n-2", "n-3"])
    expect(CARD_KEYS.at(-2)).toBe("n-55")
    expect(CARD_KEYS.at(-1)).toBe(JOKER)
  })

  it("read their number from their face, the Joker none", () => {
    expect(numberOf("n-23")).toBe(23)
    expect(numberOf(JOKER)).toBeNull()
    expect(() => numberOf("n-56")).toThrow(RangeError)
  })
})

describe("the Mission cards", () => {
  const deals = (kind: MissionKind) =>
    MISSION_KEYS.filter((key) => MISSIONS[key].kind === kind)
      .map((key) => MISSIONS[key].deal)
      .sort()

  it("are 36: 18 standard and 18 Expert (p. 4)", () => {
    expect(MISSION_KEYS).toHaveLength(36)
    expect(MISSION_KEYS.filter((key) => !MISSIONS[key].expert)).toHaveLength(18)
    expect(MISSION_KEYS.filter((key) => MISSIONS[key].expert)).toHaveLength(18)
  })

  it("deal what their card says (pp. 14–19)", () => {
    expect(deals("pass")).toEqual([3, 4, 5, 6, 7])
    expect(deals("pass-hand")).toEqual([3, 5])
    expect(deals("no-bet")).toEqual([4, 5])
    expect(deals("forehead")).toEqual([1, 2])
    expect(deals("one-more")).toEqual([2])
    expect(deals("face-up")).toEqual([4, 6])
    expect(deals("bet-kept")).toEqual([3, 6])
    expect(deals("together")).toEqual([4, 6])
    expect(deals("reversed")).toEqual([6])
    expect(deals("three-seconds")).toEqual([5, 6])
    expect(deals("first-last")).toEqual([4, 6])
    expect(deals("blind")).toEqual([3, 5])
    expect(deals("no-copy")).toEqual([4, 6])
    expect(deals("partner")).toEqual([3, 5])
    expect(deals("high-low")).toEqual([5, 7])
    expect(deals("hot")).toEqual([5, 6, 7])
    expect(deals("swap")).toEqual([5, 7])
  })

  it("pass the cards their arrows say (p. 14)", () => {
    expect(MISSIONS["pass-1-cw-3"]).toMatchObject({ count: 1, direction: "cw" })
    expect(MISSIONS["pass-2-ccw-4"]).toMatchObject({ count: 2, direction: "ccw" })
    expect(MISSIONS["pass-2-cw-6"]).toMatchObject({ count: 2, direction: "cw" })
    expect(MISSIONS["pass-3-cw-5"]).toMatchObject({ count: 3, direction: "cw" })
    expect(MISSIONS["pass-3-ccw-7"]).toMatchObject({ count: 3, direction: "ccw" })
    expect(MISSIONS["pass-hand-cw-5"]).toMatchObject({ direction: "cw" })
    expect(MISSIONS["pass-hand-ccw-3"]).toMatchObject({ direction: "ccw" })
  })

  it("forbid their bet and print their six hot numbers (pp. 14, 19)", () => {
    expect(MISSIONS["no-bet-1"].forbidden).toBe(1)
    expect(MISSIONS["no-bet-0"].forbidden).toBe(0)
    expect(MISSIONS["hot-33-38"].numbers).toEqual([33, 34, 35, 36, 37, 38])
    expect(MISSIONS["hot-3-8"].numbers).toEqual([3, 4, 5, 6, 7, 8])
    expect(MISSIONS["hot-47-52"].numbers).toEqual([47, 48, 49, 50, 51, 52])
  })

  it("never deal more cards than the deck holds, at the most players", () => {
    for (const key of MISSION_KEYS) expect(MISSIONS[key].deal * MAX_PLAYERS, key).toBeLessThanOrEqual(CATALOGUE.length)
  })
})
