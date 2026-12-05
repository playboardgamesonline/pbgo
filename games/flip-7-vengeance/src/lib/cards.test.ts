import { CARDS } from "@flip-7-vengeance/engine"
import { describe, expect, it } from "vitest"
import { cardName, cardNames, isModifier, isZero } from "./cards"

const NAMES = { zero: "The Zero", "unlucky-7": "Unlucky 7", "lucky-13": "Lucky 13", steal: "Steal", "flip-four": "Flip Four" }

describe("the name of a card", () => {
  it("is the figure printed on a Number card or a Modifier card, with the signs the Studio lists them under, and no word to translate", () => {
    expect(cardName("number-1", NAMES)).toBe("1")
    expect(cardName("number-13", NAMES)).toBe("13")
    expect(cardName("minus-2", NAMES)).toBe("−2")
    expect(cardName("minus-10", NAMES)).toBe("−10")
    expect(cardName("divide-2", NAMES)).toBe("÷2")
  })

  it("is the name of a Special Number card or an Action card in the language asked, which Sanity holds", () => {
    expect(cardName("zero", NAMES)).toBe("The Zero")
    expect(cardName("lucky-13", { ...NAMES, "lucky-13": "13 Porte-bonheur" })).toBe("13 Porte-bonheur")
    expect(cardName("swap", { swap: "[missing: cards.swap]" })).toBe("[missing: cards.swap]")
  })

  it("is written as it is for a key the catalogue does not know, never a crash", () => {
    expect(cardName("joker", NAMES)).toBe("joker")
    expect(cardName("toString", NAMES)).toBe("toString")
  })

  it("is something for every card of the engine's catalogue", () => {
    for (const key of Object.keys(CARDS)) expect(cardName(key, NAMES), key).not.toBe("")
  })

  it("lists several cards one after the other", () => {
    expect(cardNames(["number-3", "minus-4", "steal"], NAMES)).toBe("3, −4, Steal")
    expect(cardNames([], NAMES)).toBe("")
  })
})

describe("the kinds the board lays apart", () => {
  it("knows the Modifier cards, which lie in a row above the Number cards", () => {
    for (const key of ["minus-2", "minus-4", "minus-6", "minus-8", "minus-10", "divide-2"]) expect(isModifier(key), key).toBe(true)
    for (const key of ["number-7", "zero", "unlucky-7", "lucky-13", "steal", "nothing"]) expect(isModifier(key), key).toBe(false)
  })

  it("knows The Zero, which keeps its holder from staying", () => {
    expect(isZero("zero")).toBe(true)
    for (const key of ["number-7", "unlucky-7", "lucky-13", "minus-2", "nothing"]) expect(isZero(key), key).toBe(false)
  })
})
