import { describe, expect, it } from "vitest"
import { CARDS, CATALOGUE, COLORS, COLORS_OUT_AT_TWO, HAND_SIZE, NUMBERS, cardKey, cardType } from "./catalogue"
import { OPTIONS, TARGET_SCORE } from "./options"
import { END_RULE, handPoints } from "./scoring"

// The box (rulebook, p. 1): 54 cards numbered 1 to 9 in 6 colours, one card of each number in each colour.

describe("the box", () => {
  it("holds 54 cards, numbered 1 to 9 in six colours (p. 1)", () => {
    expect(CATALOGUE).toHaveLength(54)
    expect(COLORS).toHaveLength(6)
    expect([...NUMBERS]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
  })

  it("has one card of each number in each colour, so every card is the only one of its kind", () => {
    expect(new Set(CATALOGUE).size).toBe(54)
    for (const color of COLORS) for (const number of NUMBERS) expect(CATALOGUE.filter((key) => CARDS[key].color === color && CARDS[key].number === number), `${color} ${number}`).toHaveLength(1)
  })

  it("names the colours as the owner's card files do, the rulebook naming none: the keys of the Studio", () => {
    expect([...COLORS]).toEqual(["black", "blue", "green", "orange", "pink", "red"])
  })

  it("keys each card by its colour and its number, the id of its Sanity document and the name of its art file", () => {
    expect(cardKey("red", 3)).toBe("card-red-3")
    expect(CARDS["card-red-3"]).toEqual({ color: "red", number: 3 })
    for (const key of CATALOGUE) expect(key).toBe(cardKey(CARDS[key].color, CARDS[key].number))
  })

  it("lists the cards colour by colour, 1 to 9 in each: the order of the Studio's list", () => {
    expect(CATALOGUE.slice(0, 10)).toEqual(["card-black-1", "card-black-2", "card-black-3", "card-black-4", "card-black-5", "card-black-6", "card-black-7", "card-black-8", "card-black-9", "card-blue-1"])
    expect(CATALOGUE.at(-1)).toBe("card-red-9")
  })

  it("reads a card by its key, and refuses a key that is no card: a bug of the game, never a player's mistake", () => {
    expect(cardType("card-pink-9")).toEqual({ color: "pink", number: 9 })
    expect(() => cardType("card-purple-1" as never)).toThrow(RangeError)
    expect(() => cardType("toString" as never)).toThrow(RangeError)
  })

  it("deals 9 cards to each player, and takes two colours out at two players (p. 1, the 2 player variant)", () => {
    expect(HAND_SIZE).toBe(9)
    expect(COLORS_OUT_AT_TWO).toBe(2)
  })
})

describe("the points", () => {
  it("count one point for each card left in a hand, none for an empty hand (p. 1)", () => {
    expect(handPoints([])).toBe(0)
    expect(handPoints(["card-red-1"])).toBe(1)
    expect(handPoints(["card-red-9", "card-blue-9", "card-green-2", "card-black-5"])).toBe(4)
  })

  it("end the game after the deal that leaves a total at 15 or more; the fewest points win and a tie shares the win (p. 1)", () => {
    expect(TARGET_SCORE).toBe(15)
    expect(END_RULE).toEqual({ target: 15, wins: "low", tie: "shared" })
  })

  it("leave nothing to set: the game has no option", () => {
    expect(OPTIONS).toEqual({})
  })
})
