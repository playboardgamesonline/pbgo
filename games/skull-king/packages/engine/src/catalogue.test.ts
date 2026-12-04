import { describe, expect, it } from "vitest"
import { CARDS, CARD_KEYS, CATALOGUE, type CardKey, DECK, NUMBERS, SPECIALS, SPECIAL_KEYS, SUITED_KEYS, SUITS, TOP_NUMBER, TRUMP, cardType } from "./catalogue"
import { OPTIONS } from "./options"

const count = (wanted: (key: CardKey) => boolean) => CATALOGUE.filter(wanted).length
const roleCount = (role: string) => count((key) => CARDS[key].kind === "special" && (CARDS[key] as { role: string }).role === role)

describe("the box (booklet, p. 3)", () => {
  it("holds the 70 cards of the base game: 56 suited cards and 14 special cards", () => {
    expect(CATALOGUE).toHaveLength(70)
    expect(DECK.reduce((sum, entry) => sum + entry.copies, 0)).toBe(70)
    expect(count((key) => CARDS[key].kind === "suited")).toBe(56)
    expect(count((key) => CARDS[key].kind === "special")).toBe(14)
  })

  it("numbers 1 to 14 in four suits, one card of each (pp. 3, 8)", () => {
    expect(SUITS).toEqual(["parrot", "map", "chest", "jolly-roger"])
    expect(NUMBERS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])
    for (const suit of SUITS) expect(count((key) => CARDS[key].kind === "suited" && (CARDS[key] as { suit: string }).suit === suit), suit).toBe(14)
    expect(TOP_NUMBER).toBe(14)
  })

  it("makes the Jolly Roger the trump suit and the three others the standard suits (pp. 4, 8)", () => {
    expect(TRUMP).toBe("jolly-roger")
  })

  it("has 5 Pirates, the Tigress, the Skull King, 2 Mermaids and 5 Escapes (pp. 3, 10–11)", () => {
    expect([roleCount("pirate"), roleCount("tigress"), roleCount("skull-king"), roleCount("mermaid"), roleCount("escape")]).toEqual([5, 1, 1, 2, 5])
  })

  it("names the faces with the Studio's keys: a suited face by its suit and number, a special face as the owner's files do", () => {
    expect(SUITED_KEYS[0]).toBe("parrot-1")
    expect(SUITED_KEYS.at(-1)).toBe("jolly-roger-14")
    for (const key of SUITED_KEYS) {
      const type = CARDS[key]
      expect(type.kind, key).toBe("suited")
      if (type.kind === "suited") expect(key).toBe(`${type.suit}-${type.number}`)
    }
    expect(SPECIAL_KEYS).toEqual(["pirate-rosie", "pirate-bendt", "pirate-rascal", "pirate-juanita", "pirate-harry", "tigress", "skull-king", "mermaid-alyra", "mermaid-sirena", "escape"])
    for (const key of SPECIAL_KEYS) expect(CARDS[key]).toEqual({ kind: "special", role: SPECIALS[key] })
    expect(Object.keys(CARDS)).toEqual([...CARD_KEYS])
    expect(new Set(CARD_KEYS).size).toBe(66)
  })

  it("leaves out the cards taken out at setup: the Loot cards, the Kraken, the White Whale and the blank cards (p. 5)", () => {
    for (const key of ["loot", "kraken", "white-whale", "blank"]) {
      expect(CATALOGUE).not.toContain(key)
      expect(() => cardType(key)).toThrow(RangeError)
    }
  })

  it("lays the catalogue out face by face, the copies of a face side by side", () => {
    expect(CATALOGUE.slice(0, 2)).toEqual(["parrot-1", "parrot-2"])
    expect(CATALOGUE.slice(-5)).toEqual(["escape", "escape", "escape", "escape", "escape"])
    expect(DECK.map((entry) => entry.type)).toEqual([...CARD_KEYS])
  })

  it("reads a face's rules, and refuses a key that is no face", () => {
    expect(cardType("jolly-roger-14")).toEqual({ kind: "suited", suit: "jolly-roger", number: 14 })
    expect(cardType("tigress")).toEqual({ kind: "special", role: "tigress" })
    expect(() => cardType("parrot-15")).toThrow(RangeError)
    expect(() => cardType("toString")).toThrow(RangeError)
  })
})

describe("the options", () => {
  it("are none: the base game has no setting (the advanced rules are later work)", () => {
    expect(OPTIONS).toEqual({})
  })
})
