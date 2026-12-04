import { describe, expect, it } from "vitest"
import { CATALOGUE, CONNECTED, COPIES, NUMBERS, SEVEN, TRIOS_TO_WIN, areConnected, connectedTo, dealOf } from "./catalogue"

describe("the box (leaflet p. 1)", () => {
  it("holds 36 cards, the numbers 1 to 12, three of each", () => {
    expect([...NUMBERS]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(COPIES).toBe(3)
    expect(CATALOGUE).toHaveLength(36)
    for (const number of NUMBERS) expect(CATALOGUE.filter((card) => card === number), String(number)).toHaveLength(3)
  })

  it("lists the cards number by number, so that a card is its index", () => {
    expect(CATALOGUE.slice(0, 6)).toEqual([1, 1, 1, 2, 2, 2])
    expect(CATALOGUE.slice(-3)).toEqual([12, 12, 12])
  })

  it("wins with three trios in the Simple mode, or with the 7 trio in either mode", () => {
    expect(TRIOS_TO_WIN).toBe(3)
    expect(SEVEN).toBe(7)
  })
})

describe("the connected numbers (leaflet p. 1, the bottom corners of the cards)", () => {
  it("are the eight pairs the cards print: 1–6, 1–8, 2–5, 2–9, 3–4, 3–10, 4–11, 5–12", () => {
    expect(CONNECTED.map(([a, b]) => `${a}-${b}`)).toEqual(["1-6", "1-8", "2-5", "2-9", "3-4", "3-10", "4-11", "5-12"])
  })

  it("go both ways, as each pair is printed on both of its cards", () => {
    for (const [a, b] of CONNECTED) {
      expect(areConnected(a, b), `${a}-${b}`).toBe(true)
      expect(areConnected(b, a), `${b}-${a}`).toBe(true)
    }
  })

  it("give each number what its corners print: the 7 none, the 6, 8, 9, 10, 11 and 12 one each", () => {
    expect(connectedTo(1)).toEqual([6, 8])
    expect(connectedTo(2)).toEqual([5, 9])
    expect(connectedTo(3)).toEqual([4, 10])
    expect(connectedTo(4)).toEqual([3, 11])
    expect(connectedTo(5)).toEqual([2, 12])
    expect(connectedTo(7)).toEqual([])
    expect([6, 8, 9, 10, 11, 12].map((n) => connectedTo(n as 6)).map((list) => list.length)).toEqual([1, 1, 1, 1, 1, 1])
  })

  it("never connect a number to itself, nor the leaflet's own counter-example, the 2 and the 3", () => {
    for (const number of NUMBERS) expect(areConnected(number, number)).toBe(false)
    expect(areConnected(2, 3)).toBe(false)
    expect(areConnected(2, 5) && areConnected(2, 9)).toBe(true)
  })
})

describe("the deal (leaflet p. 2)", () => {
  it("gives 9, 7, 6 or 5 cards to each hand and 9, 8, 6 or 6 to the middle at 3 to 6 players, every card in play", () => {
    expect([3, 4, 5, 6].map(dealOf)).toEqual([
      { hand: 9, middle: 9 },
      { hand: 7, middle: 8 },
      { hand: 6, middle: 6 },
      { hand: 5, middle: 6 },
    ])
    for (const players of [3, 4, 5, 6]) expect(players * dealOf(players).hand + dealOf(players).middle).toBe(36)
  })

  it("deals no table the leaflet does not seat: a bug of the caller", () => {
    expect(() => dealOf(2)).toThrow(RangeError)
    expect(() => dealOf(7)).toThrow(RangeError)
  })
})
