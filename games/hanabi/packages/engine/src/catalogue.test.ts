import { describe, expect, it } from "vitest"
import { CATALOGUE, CLUE_TOKENS, COLORS, COPIES, FACES, MISTAKES_TO_LOSE, RATING_KEYS, RATINGS, TOP_SCORE, VALUES, copiesOf, faceKey, partsOf, ratingOf } from "./catalogue"

describe("the box (2019 rulebook, p. 1)", () => {
  it("holds 50 cards of five colours, white, red, blue, yellow and green", () => {
    expect(COLORS).toEqual(["white", "red", "blue", "yellow", "green"])
    expect(CATALOGUE).toHaveLength(50)
    for (const color of COLORS) expect(CATALOGUE.filter((face) => partsOf(face).color === color)).toHaveLength(10)
  })

  it("gives each colour the values 1, 1, 1, 2, 2, 3, 3, 4, 4 and 5", () => {
    expect(VALUES).toEqual([1, 2, 3, 4, 5])
    expect(COPIES).toEqual([3, 2, 2, 2, 1])
    for (const color of COLORS) {
      const values = CATALOGUE.filter((face) => partsOf(face).color === color).map((face) => partsOf(face).value)
      expect(values).toEqual([1, 1, 1, 2, 2, 3, 3, 4, 4, 5])
    }
    expect(VALUES.map(copiesOf)).toEqual([3, 2, 2, 2, 1])
  })

  it("names a face by its colour and its value, as the Studio's card does after `card-`", () => {
    expect(faceKey("red", 3)).toBe("red-3")
    expect(FACES).toHaveLength(25)
    expect(new Set(FACES).size).toBe(25)
    expect(FACES.slice(0, 5)).toEqual(["white-1", "white-2", "white-3", "white-4", "white-5"])
    expect(partsOf("green-5")).toEqual({ color: "green", value: 5 })
    expect(new Set(CATALOGUE)).toEqual(new Set(FACES))
  })

  it("refuses a key that is no face of the game: a bug of the caller, never a player's", () => {
    expect(() => partsOf("multi-1" as never)).toThrow(RangeError)
  })

  it("has 8 blue tokens and 3 red tokens", () => {
    expect(CLUE_TOKENS).toBe(8)
    expect(MISTAKES_TO_LOSE).toBe(3)
  })
})

describe("the rating of a score (pp. 6–7)", () => {
  it("covers every score from 0 to 25 once, lowest first, with the keys of the Studio", () => {
    expect(RATINGS.map((rating) => rating.key)).toEqual([...RATING_KEYS])
    expect(RATING_KEYS).toEqual(["risible", "mediocre", "honorable", "excellent", "extraordinary", "legendary"])
    expect(TOP_SCORE).toBe(25)
    for (let score = 0; score <= TOP_SCORE; score++) expect(RATINGS.filter(({ from, to }) => score >= from && score <= to)).toHaveLength(1)
  })

  it("rates 5 or less Laughable, 6 to 10 Mediocre, 11 to 15 Honorable, 16 to 20 Excellent, 21 to 24 Extraordinary and 25 Legendary", () => {
    expect([0, 5].map(ratingOf)).toEqual(["risible", "risible"])
    expect([6, 10].map(ratingOf)).toEqual(["mediocre", "mediocre"])
    expect([11, 15].map(ratingOf)).toEqual(["honorable", "honorable"])
    expect([16, 20].map(ratingOf)).toEqual(["excellent", "excellent"])
    expect([21, 24].map(ratingOf)).toEqual(["extraordinary", "extraordinary"])
    expect(ratingOf(25)).toBe("legendary")
  })

  it("has no rating for a score the base game cannot reach", () => {
    expect(() => ratingOf(26)).toThrow(RangeError)
    expect(() => ratingOf(-1)).toThrow(RangeError)
  })
})
