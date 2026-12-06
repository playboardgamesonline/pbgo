import { describe, expect, it } from "vitest"
import {
  CATALOGUE,
  COLOR_CARDS,
  COLORS,
  COMMANDER_CARD,
  ROCKET_CARDS,
  TASK_KEYS,
  TOKENS,
  TRUMP,
  VALUES,
  colorKey,
  isArrowToken,
  isNumberToken,
  isRocket,
  rankOfToken,
  suitOf,
  valueOf,
} from "./catalogue"

describe("the box (p. 2)", () => {
  it("holds 40 playing cards: 1 to 9 in each of the four colors, then the rockets 1 to 4, each once", () => {
    expect(CATALOGUE).toHaveLength(40)
    expect(new Set(CATALOGUE).size).toBe(40)
    expect(COLORS).toEqual(["pink", "blue", "green", "yellow"])
    for (const color of COLORS) expect(COLOR_CARDS.filter((key) => suitOf(key) === color).map(valueOf)).toEqual([...VALUES])
    expect(ROCKET_CARDS).toEqual(["rocket-1", "rocket-2", "rocket-3", "rocket-4"])
    expect(CATALOGUE).toEqual([...COLOR_CARDS, ...ROCKET_CARDS])
  })

  it("has a task card for each color card, and none for a rocket (p. 8)", () => {
    expect(TASK_KEYS).toEqual(COLOR_CARDS)
    expect(TASK_KEYS.some((key) => isRocket(key))).toBe(false)
  })

  it("has ten task tokens: the numbers 1 to 5, the Ω and the arrows of one to four chevrons (p. 14)", () => {
    expect(TOKENS).toEqual(["number-1", "number-2", "number-3", "number-4", "number-5", "omega", "arrow-1", "arrow-2", "arrow-3", "arrow-4"])
    expect(TOKENS.filter(isNumberToken).map(rankOfToken)).toEqual([1, 2, 3, 4, 5])
    expect(TOKENS.filter(isArrowToken).map(rankOfToken)).toEqual([1, 2, 3, 4])
    expect(rankOfToken("omega")).toBeNull()
    expect(isNumberToken(null) || isArrowToken(null)).toBe(false)
  })

  it("reads a card's suit and value from its face, the rockets being the trump suit (pp. 3–4)", () => {
    expect(colorKey("pink", 7)).toBe("pink-7")
    expect([suitOf("pink-7"), valueOf("pink-7")]).toEqual(["pink", 7])
    expect([suitOf("rocket-4"), valueOf("rocket-4")]).toEqual([TRUMP, 4])
    expect(CATALOGUE.filter(isRocket)).toEqual(ROCKET_CARDS)
  })

  it("makes the rocket 4 the commander's card (p. 8)", () => {
    expect(COMMANDER_CARD).toBe("rocket-4")
  })
})
