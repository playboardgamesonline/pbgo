import { describe, expect, it } from "vitest"
import { CARDS, CATALOGUE, type CardKey, DECK, STAR, activeValue, cardType, cardsInPlay, symbolsOut } from "./catalogue"
import { OPTIONS, ROUNDS_TO_WIN, TOKENS_TO_WIN, targetOf } from "./options"

const keys = Object.keys(CARDS) as CardKey[]
const copiesWith = (symbols: readonly string[]) => CATALOGUE.filter((key) => symbols.includes(CARDS[key].setup)).length

describe("the box (the owner's card sheet, read in the rules spec, Components)", () => {
  it("holds 40 cards of 36 faces (p. 1: 40 cards)", () => {
    expect(keys).toHaveLength(36)
    expect(CATALOGUE).toHaveLength(40)
    expect(DECK.reduce((sum, entry) => sum + entry.copies, 0)).toBe(40)
  })

  it("has 2/4, 2/5, 1/6 and 1/7 twice, with no setup symbol, and every other face once", () => {
    const twice = DECK.filter((entry) => entry.copies === 2).map((entry) => entry.type)
    expect(twice).toEqual(["2-4", "2-5", "1-6", "1-7"])
    for (const key of twice) expect(CARDS[key].setup).toBe("none")
    expect(DECK.every((entry) => entry.copies === 1 || entry.copies === 2)).toBe(true)
  })

  it("names each face by its two numbers as the sheet draws them, then its setup symbol or its star", () => {
    for (const key of keys) {
      const { top, bottom, setup, star } = CARDS[key]
      expect(key).toBe(`${top}-${bottom}${setup !== "none" ? `-${setup}` : star ? "-star" : ""}`)
      for (const value of [top, bottom]) expect(Number.isInteger(value) && value >= 1 && value <= 10, key).toBe(true)
      expect(top, key).not.toBe(bottom)
    }
  })

  it("counts 26 cards with no setup symbol, 4 with 2 dots, 6 with 4 dots and 4 with 5 dots", () => {
    expect([copiesWith(["none"]), copiesWith(["d2"]), copiesWith(["d4"]), copiesWith(["d5"])]).toEqual([26, 4, 6, 4])
  })

  it("puts the ★ on the 1/5 alone, which has no setup symbol, so it is in every game (pp. 1–2)", () => {
    expect(keys.filter((key) => CARDS[key].star)).toEqual([STAR])
    expect(CARDS[STAR]).toEqual({ top: 1, bottom: 5, setup: "none", star: true })
  })

  it("reads a face's value from the way it is held: the top number as printed, the bottom one turned (p. 1)", () => {
    expect(activeValue("2-4", false)).toBe(2)
    expect(activeValue("2-4", true)).toBe(4)
    expect(activeValue("7-6-d5", false)).toBe(7)
    expect(activeValue("7-6-d5", true)).toBe(6)
    expect(() => cardType("2/4")).toThrow(RangeError)
    expect(cardType("1-10-d2")).toEqual({ top: 1, bottom: 10, setup: "d2", star: false })
  })
})

describe("the cards of a table (pp. 1–2)", () => {
  it("takes out nothing at five players, the 5 dots at four, the 4 and 5 dots at three, the 2, 4 and 5 dots at two", () => {
    expect([5, 4, 3, 2].map(symbolsOut)).toEqual([[], ["d5"], ["d4", "d5"], ["d2", "d4", "d5"]])
  })

  it("leaves 40, 36, 30 and 26 cards, which deal 8, 9, 10 and 13 to each player", () => {
    expect([5, 4, 3, 2].map((players) => cardsInPlay(players).length)).toEqual([40, 36, 30, 26])
    for (const players of [2, 3, 4, 5]) expect(cardsInPlay(players).length % players, `${players} players`).toBe(0)
    expect([5, 4, 3, 2].map((players) => cardsInPlay(players).length / players)).toEqual([8, 9, 10, 13])
  })

  it("keeps the star card at every number of players", () => {
    for (const players of [2, 3, 4, 5]) expect(cardsInPlay(players).map((index) => CATALOGUE[index]), `${players} players`).toContain(STAR)
  })
})

describe("what wins", () => {
  it("is 4 letter tokens at three to five players and 2 rounds at two (p. 2), and no option moves it", () => {
    expect([TOKENS_TO_WIN, ROUNDS_TO_WIN]).toEqual([4, 2])
    expect([2, 3, 4, 5].map(targetOf)).toEqual([2, 4, 4, 4])
    expect(OPTIONS).toEqual({})
  })
})
