import { describe, expect, it } from "vitest"
import { EMPTY_RATING_MEMORY, parseRatingMemory, RATING_RULES, ratingAnswered, ratingShown, shouldAskRating } from "./session-rating"

const DAY = 24 * 60 * 60 * 1000
const T0 = Date.UTC(2026, 11, 15)

describe("shouldAskRating", () => {
  it("asks the first time a game is finished on this device", () => {
    expect(shouldAskRating(EMPTY_RATING_MEMORY, "skyjo", T0)).toBe(true)
  })

  it("never asks twice within a few days, even about another game", () => {
    const asked = ratingAnswered(ratingShown(EMPTY_RATING_MEMORY, "skyjo", T0), "skyjo")
    expect(shouldAskRating(asked, "odin", T0 + DAY)).toBe(false)
    expect(shouldAskRating(asked, "odin", T0 + RATING_RULES.gapMs)).toBe(true)
  })

  it("asks again about the same game only after a week", () => {
    const asked = ratingAnswered(ratingShown(EMPTY_RATING_MEMORY, "skyjo", T0), "skyjo")
    expect(shouldAskRating(asked, "skyjo", T0 + 3 * DAY)).toBe(false)
    expect(shouldAskRating(asked, "skyjo", T0 + RATING_RULES.gapMs)).toBe(false)
    expect(shouldAskRating(asked, "skyjo", T0 + 7 * DAY - 1)).toBe(false)
    expect(shouldAskRating(asked, "skyjo", T0 + 7 * DAY)).toBe(true)
  })

  it("stops asking about a game that was left unanswered twice", () => {
    let memory = ratingShown(EMPTY_RATING_MEMORY, "skyjo", T0)
    memory = ratingShown(memory, "skyjo", T0 + 8 * DAY)
    expect(shouldAskRating(memory, "skyjo", T0 + 400 * DAY)).toBe(false)
    expect(shouldAskRating(memory, "odin", T0 + 400 * DAY)).toBe(true)
  })

  it("stops asking at all after three questions in a row left unanswered", () => {
    let memory = ratingShown(EMPTY_RATING_MEMORY, "skyjo", T0)
    memory = ratingShown(memory, "odin", T0 + 10 * DAY)
    memory = ratingShown(memory, "trio", T0 + 20 * DAY)
    expect(shouldAskRating(memory, "hanabi", T0 + 100 * DAY)).toBe(false)
  })

  it("forgives the unanswered ones once a mark is given", () => {
    let memory = ratingShown(EMPTY_RATING_MEMORY, "skyjo", T0)
    memory = ratingShown(memory, "odin", T0 + 10 * DAY)
    memory = ratingAnswered(ratingShown(memory, "trio", T0 + 20 * DAY), "trio")
    expect(shouldAskRating(memory, "hanabi", T0 + 100 * DAY)).toBe(true)
  })
})

describe("parseRatingMemory", () => {
  it("reads what it wrote and shrugs off anything else", () => {
    const memory = ratingShown(EMPTY_RATING_MEMORY, "skyjo", T0)
    expect(parseRatingMemory(JSON.stringify(memory))).toEqual(memory)
    expect(parseRatingMemory("not json")).toEqual(EMPTY_RATING_MEMORY)
    expect(parseRatingMemory(null)).toEqual(EMPTY_RATING_MEMORY)
    expect(parseRatingMemory(JSON.stringify({ games: { skyjo: { asked: "x", ignored: -2 } } }))).toEqual({ last: null, ignored: 0, games: { skyjo: { asked: 0, ignored: 0 } } })
  })
})
