import { describe, expect, it } from "vitest"
import { AVALANCHE_RATINGS, BASE_COLORS, BONUS_TILES, CATALOGUE, CLUE_COLORS, CLUE_TOKENS, COLORS, COPIES, FACES, MISTAKES_TO_LOSE, RATING_KEYS, RATINGS, TOP_SCORE, VALUES, catalogueOf, copiesOf, faceKey, partsOf, ratingOf } from "./catalogue"

describe("the box (2019 rulebook, p. 1)", () => {
  it("holds 50 cards of five colours, white, red, blue, yellow and green", () => {
    expect(BASE_COLORS).toEqual(["white", "red", "blue", "yellow", "green"])
    expect(CATALOGUE).toHaveLength(50)
    for (const color of BASE_COLORS) expect(CATALOGUE.filter((face) => partsOf(face).color === color)).toHaveLength(10)
  })

  it("gives each colour the values 1, 1, 1, 2, 2, 3, 3, 4, 4 and 5", () => {
    expect(VALUES).toEqual([1, 2, 3, 4, 5])
    expect(COPIES).toEqual([3, 2, 2, 2, 1])
    for (const color of BASE_COLORS) {
      const values = CATALOGUE.filter((face) => partsOf(face).color === color).map((face) => partsOf(face).value)
      expect(values).toEqual([1, 1, 1, 2, 2, 3, 3, 4, 4, 5])
    }
    expect(VALUES.map((value) => copiesOf(value))).toEqual([3, 2, 2, 2, 1])
  })

  it("names a face by its colour and its value, as the Studio's card does after `card-`", () => {
    expect(faceKey("red", 3)).toBe("red-3")
    expect(FACES).toHaveLength(35)
    expect(new Set(FACES).size).toBe(35)
    expect(FACES.slice(0, 5)).toEqual(["white-1", "white-2", "white-3", "white-4", "white-5"])
    expect(partsOf("green-5")).toEqual({ color: "green", value: 5 })
    expect(new Set(CATALOGUE)).toEqual(new Set(FACES.slice(0, 25)))
  })

  it("refuses a key that is no face of the game: a bug of the caller, never a player's", () => {
    expect(() => partsOf("purple-1" as never)).toThrow(RangeError)
    expect(() => partsOf("red-6" as never)).toThrow(RangeError)
  })

  it("has 8 blue tokens and 3 red tokens", () => {
    expect(CLUE_TOKENS).toBe(8)
    expect(MISTAKES_TO_LOSE).toBe(3)
  })
})

describe("the cards of the expansions (Grands Feux, pp. 9–10)", () => {
  it("adds the multicolor and the black colours after the five of the base game, in the order of the Studio", () => {
    expect(COLORS).toEqual(["white", "red", "blue", "yellow", "green", "multi", "black"])
    expect(CLUE_COLORS).toEqual(BASE_COLORS)
  })

  it("gives the multicolor colour the curve of the others and the black one the curve turned around, three 5s and one 1", () => {
    const valuesOf = (color: "multi" | "black") => catalogueOf([color]).map((face) => partsOf(face).value)
    expect(valuesOf("multi")).toEqual([1, 1, 1, 2, 2, 3, 3, 4, 4, 5])
    expect(valuesOf("black")).toEqual([1, 2, 2, 3, 3, 4, 4, 5, 5, 5])
    expect(copiesOf(5, "black")).toBe(3)
  })

  it("lists a table's cards colour by colour, the base game's first and in their old order, so a stored game reads the same", () => {
    expect(catalogueOf(BASE_COLORS)).toEqual(CATALOGUE)
    expect(catalogueOf([...BASE_COLORS, "multi", "black"])).toHaveLength(70)
    expect(catalogueOf([...BASE_COLORS, "black"]).slice(0, 50)).toEqual(CATALOGUE)
  })

  it("has the six bonus tiles of 5 Flamboyants in the order of the rulebook (p. 11)", () => {
    expect(BONUS_TILES).toEqual(["extraClue", "repair", "colorClue", "numberClue", "recycle", "secondChance"])
  })
})

describe("the rating of a score (pp. 6–7)", () => {
  it("covers every score from 0 to 25 once, lowest first, with the keys of the Studio", () => {
    expect(RATINGS.map((rating) => rating.key)).toEqual(RATING_KEYS.slice(0, 6))
    expect(RATING_KEYS).toEqual(["risible", "mediocre", "honorable", "excellent", "extraordinary", "legendary", "divine"])
    expect(TOP_SCORE).toBe(25)
    for (let score = 0; score <= TOP_SCORE; score++) expect(RATINGS.filter(({ from, to }) => score >= from && score <= to)).toHaveLength(1)
  })

  it("rates 5 or less Laughable, 6 to 10 Mediocre, 11 to 15 Honorable, 16 to 20 Excellent, 21 to 24 Extraordinary and 25 Legendary", () => {
    expect([0, 5].map((score) => ratingOf(score))).toEqual(["risible", "risible"])
    expect([6, 10].map((score) => ratingOf(score))).toEqual(["mediocre", "mediocre"])
    expect([11, 15].map((score) => ratingOf(score))).toEqual(["honorable", "honorable"])
    expect([16, 20].map((score) => ratingOf(score))).toEqual(["excellent", "excellent"])
    expect([21, 24].map((score) => ratingOf(score))).toEqual(["extraordinary", "extraordinary"])
    expect(ratingOf(25)).toBe("legendary")
  })

  it("rates 25 to 29 Legendary and 30 Divine with Avalanche of Colors (Grands Feux, p. 9)", () => {
    for (let score = 0; score <= 30; score++) expect(AVALANCHE_RATINGS.filter(({ from, to }) => score >= from && score <= to)).toHaveLength(1)
    expect([25, 29, 30].map((score) => ratingOf(score, true))).toEqual(["legendary", "legendary", "divine"])
    expect(ratingOf(24, true)).toBe("extraordinary")
  })

  it("has no rating for a score the base game cannot reach", () => {
    expect(() => ratingOf(26)).toThrow(RangeError)
    expect(() => ratingOf(-1)).toThrow(RangeError)
  })
})
