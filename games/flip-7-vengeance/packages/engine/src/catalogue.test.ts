import { describe, expect, it } from "vitest"
import { CARDS, CATALOGUE, DECK, cardType, isSpecial, numberValue } from "./catalogue"

// The box, as the booklet lists it (pages 2 and 3): 108 cards, 92 Number cards (89 plain ones and the three Special Number cards), 6 Modifier
// cards and 10 Action cards.

const copiesOf = (face: string) => CATALOGUE.filter((candidate) => candidate === face).length

describe("the box", () => {
  it("holds the 108 cards of the booklet (p. 2)", () => {
    expect(CATALOGUE).toHaveLength(108)
    expect(DECK.reduce((total, { copies }) => total + copies, 0)).toBe(108)
  })

  it("holds 89 plain Number cards: as many copies as the number, but six 7s and twelve 13s (p. 2)", () => {
    expect(CATALOGUE.filter((face) => cardType(face).kind === "number")).toHaveLength(89)
    for (let value = 1; value <= 13; value++) {
      const expected = value === 7 ? 6 : value === 13 ? 12 : value
      expect(copiesOf(`number-${value}`), `number-${value}`).toBe(expected)
    }
  })

  it("holds the three Special Number cards once each, worth 0, 7 and 13, which make thirteen 13s and seven 7s with the others (p. 2)", () => {
    expect(cardType("zero")).toEqual({ kind: "special", value: 0, effect: "zero" })
    expect(cardType("unlucky-7")).toEqual({ kind: "special", value: 7, effect: "unlucky-7" })
    expect(cardType("lucky-13")).toEqual({ kind: "special", value: 13, effect: "lucky-13" })
    for (const face of ["zero", "unlucky-7", "lucky-13"]) expect(copiesOf(face), face).toBe(1)
    const valueCount = (value: number) => CATALOGUE.filter((face) => numberValue(cardType(face)) === value).length
    expect(valueCount(13)).toBe(13)
    expect(valueCount(7)).toBe(7)
    expect(valueCount(0)).toBe(1)
    expect(CATALOGUE.filter((face) => numberValue(cardType(face)) !== null)).toHaveLength(92)
  })

  it("holds the six Modifier cards once each: −2, −4, −6, −8, −10 and ÷2 (p. 3)", () => {
    const modifiers = CATALOGUE.filter((face) => cardType(face).kind === "modifier")
    expect([...modifiers].sort()).toEqual(["divide-2", "minus-10", "minus-2", "minus-4", "minus-6", "minus-8"])
    expect(cardType("minus-6")).toEqual({ kind: "modifier", minus: 6, divide: 1 })
    expect(cardType("divide-2")).toEqual({ kind: "modifier", minus: 0, divide: 2 })
  })

  it("holds two of each Action card: Just One More!, Flip Four!, Swap, Steal and Discard (p. 3)", () => {
    expect(CATALOGUE.filter((face) => cardType(face).kind === "action")).toHaveLength(10)
    for (const face of ["just-one-more", "flip-four", "swap", "steal", "discard"]) {
      expect(copiesOf(face), face).toBe(2)
      expect(cardType(face), face).toEqual({ kind: "action", effect: face })
    }
  })

  it("names the faces with the Studio's keys, in the order of its lists: the numbers, the special numbers, the action cards, the modifiers", () => {
    expect(Object.keys(CARDS)).toEqual([
      ...Array.from({ length: 13 }, (_, i) => `number-${i + 1}`),
      "zero",
      "unlucky-7",
      "lucky-13",
      "just-one-more",
      "flip-four",
      "swap",
      "steal",
      "discard",
      "minus-2",
      "minus-4",
      "minus-6",
      "minus-8",
      "minus-10",
      "divide-2",
    ])
    expect(DECK.map(({ type }) => type)).toEqual(Object.keys(CARDS))
  })

  it("gives every plain Number card the value its key says", () => {
    for (const [face, card] of Object.entries(CARDS)) if (card.kind === "number") expect(face).toBe(`number-${card.value}`)
  })

  it("builds the catalogue from the deck, each face as many times as it has copies, in the order of the deck", () => {
    expect(CATALOGUE.slice(0, 4)).toEqual(["number-1", "number-2", "number-2", "number-3"])
    expect(CATALOGUE.at(-1)).toBe("divide-2")
  })

  it("reads a Number card's value, a Special Number card's included, and nothing of the others", () => {
    expect(numberValue(cardType("number-9"))).toBe(9)
    expect(numberValue(cardType("zero"))).toBe(0)
    expect(numberValue(cardType("lucky-13"))).toBe(13)
    expect(numberValue(cardType("minus-2"))).toBeNull()
    expect(numberValue(cardType("steal"))).toBeNull()
    expect(isSpecial(cardType("unlucky-7"), "unlucky-7")).toBe(true)
    expect(isSpecial(cardType("number-7"), "unlucky-7")).toBe(false)
  })

  it("refuses a face that does not exist, and the names every object has", () => {
    for (const face of ["unicorn", "", "number-0", "toString", "constructor", "__proto__"]) expect(() => cardType(face), face).toThrow(RangeError)
  })
})
