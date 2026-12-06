import { describe, expect, it } from "vitest"
import { type CardKey, cardType } from "./catalogue"
import { FLIP_7, FLIP_7_BONUS, isBust, isFlip7, lineScore, numberValues } from "./scoring"
import { scoreOf } from "./test-utils"

// "Calculate scores as follows" (booklet page 6): add the Number cards; halve the sum with the ÷2, rounded down; subtract the other Modifier
// cards, never below zero; 15 more with a Flip 7. The Zero scores zero unless the line made a Flip 7 (p. 8). The example of the booklet is the
// first test.

const numbers = (...values: number[]): CardKey[] => values.map((value) => `number-${value}` as CardKey)
const types = (faces: readonly CardKey[]) => faces.map(cardType)

describe("the example of the booklet (p. 6)", () => {
  // Seven different Number cards worth 48, the ÷2, the −4 and the Flip 7
  const line: CardKey[] = [...numbers(1, 3, 5, 7, 9, 11, 12), "divide-2", "minus-4"]

  it("1. adds the Number cards: 48", () => {
    expect(numberValues(types(line)).reduce((sum, value) => sum + value, 0)).toBe(48)
  })

  it("2. halves them with the ÷2: 24; 3. subtracts the −4: 20; 4. adds 15 for the Flip 7: 35", () => {
    expect(scoreOf(numbers(1, 3, 5, 7, 9, 11, 12).concat("divide-2"))).toBe(24 + FLIP_7_BONUS)
    expect(scoreOf(line)).toBe(35)
  })
})

describe("the order of the operations", () => {
  it("halves the Number cards before it subtracts, rounded down (pp. 6, 12)", () => {
    // 13 / 2 = 6.5, rounded down 6, then −2: 4, not (13 − 2) / 2
    expect(scoreOf(["number-13", "divide-2", "minus-2"])).toBe(4)
    expect(scoreOf(["minus-2", "divide-2", "number-13"])).toBe(4)
    expect(scoreOf(["number-9", "divide-2"])).toBe(4)
  })

  it("subtracts every Modifier card the line holds", () => {
    expect(scoreOf([...numbers(10, 11, 12), "minus-2", "minus-4", "minus-6"])).toBe(33 - 12)
  })

  it("never goes below zero (p. 12)", () => {
    expect(scoreOf(["number-3", "minus-10"])).toBe(0)
    expect(scoreOf(["minus-8"])).toBe(0)
    expect(scoreOf([])).toBe(0)
  })

  it("adds the 15 of a Flip 7 after the floor at zero: they are neither halved nor lowered", () => {
    // 0 + 1 + … + 6 = 21, halved 10, −10: 0, then 15
    expect(scoreOf(["zero", ...numbers(1, 2, 3, 4, 5, 6), "divide-2", "minus-10"])).toBe(15)
  })

  it("counts no Action card", () => {
    expect(scoreOf(["number-5", "steal", "flip-four"])).toBe(5)
  })
})

describe("the Special Number cards in a score", () => {
  it("scores zero for a line that holds The Zero without a Flip 7 (p. 8)", () => {
    expect(scoreOf(["zero", "number-12", "number-11"])).toBe(0)
    expect(scoreOf(["zero"])).toBe(0)
  })

  it("scores a line with The Zero and a Flip 7 as any other: The Zero is worth 0 and counts toward the seven (p. 8)", () => {
    expect(scoreOf(["zero", ...numbers(8, 9, 10, 11, 12, 13)])).toBe(63 + 15)
  })

  it("counts the Unlucky 7 as a 7 and the Lucky 13 as a 13", () => {
    expect(scoreOf(["unlucky-7"])).toBe(7)
    expect(scoreOf(["lucky-13", "number-13"])).toBe(26)
  })
})

describe("the bust", () => {
  it("is two Number cards of one number (pp. 1, 3), whatever the number", () => {
    expect(isBust(types(numbers(4, 8, 4)))).toBe(true)
    expect(isBust(types(numbers(12, 12)))).toBe(true)
    expect(isBust(types(numbers(1, 2, 3)))).toBe(false)
  })

  it("takes the Unlucky 7 for a 7: a 7 that comes after it busts the line (FAQ)", () => {
    expect(isBust(types(["unlucky-7", "number-7"]))).toBe(true)
  })

  it("lets a line with the Lucky 13 hold one other 13, whichever came first (p. 9, open point 7)", () => {
    expect(isBust(types(["lucky-13", "number-13"]))).toBe(false)
    expect(isBust(types(["number-13", "lucky-13"]))).toBe(false)
  })

  it("busts on a third 13, and on two 13s without the Lucky 13 (p. 9, open point 7)", () => {
    expect(isBust(types(["lucky-13", "number-13", "number-13"]))).toBe(true)
    expect(isBust(types(numbers(13, 13)))).toBe(true)
  })

  it("never comes from a Modifier card (p. 12)", () => {
    expect(isBust(types(["minus-2", "minus-4", "divide-2", "number-5"]))).toBe(false)
  })
})

describe("the Flip 7", () => {
  it("takes seven Number cards in a line that has not busted (pp. 1, 4)", () => {
    expect(FLIP_7).toBe(7)
    expect(isFlip7(types(numbers(1, 2, 3, 4, 5, 6, 7)))).toBe(true)
    expect(isFlip7(types(numbers(1, 2, 3, 4, 5, 6)))).toBe(false)
  })

  it("counts the Special Number cards (p. 8)", () => {
    expect(isFlip7(types(["zero", "unlucky-7", ...numbers(1, 2, 3, 4, 5)]))).toBe(true)
  })

  it("counts the Lucky 13 and another 13 as two of the seven (p. 9, open point 8)", () => {
    expect(isFlip7(types(["lucky-13", ...numbers(13, 1, 2, 3, 4, 5)]))).toBe(true)
    expect(scoreOf(["lucky-13", ...numbers(13, 1, 2, 3, 4, 5)])).toBe(26 + 15 + 15)
  })

  it("is made of Number cards only: the Modifier cards never count (p. 12)", () => {
    expect(isFlip7(types([...numbers(1, 2, 3, 4, 5, 6), "minus-2", "divide-2"]))).toBe(false)
  })

  it("is no Flip 7 when the line busts", () => {
    expect(isFlip7(types(numbers(1, 2, 3, 4, 5, 6, 6)))).toBe(false)
  })

  it("reads the values of the Number cards, in the order they came", () => {
    expect(numberValues(types(["number-9", "minus-2", "lucky-13", "zero"]))).toEqual([9, 13, 0])
    expect(lineScore([])).toBe(0)
  })
})
