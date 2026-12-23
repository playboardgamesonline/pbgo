import { describe, expect, it } from "vitest"
import { criteriaOf, USUAL_SEARCH } from "./search-criteria"

const range = { max: 6 }

describe("criteriaOf", () => {
  it("asks for nothing when the search is the usual one", () => {
    expect(criteriaOf("normal", USUAL_SEARCH, range)).toBeUndefined()
    expect(criteriaOf("normal", { ...USUAL_SEARCH, maxPlayers: 6 }, range)).toBeUndefined()
  })

  it("says the speed, the expansions and the limit that were set", () => {
    expect(criteriaOf("normal", { pace: "fast", expansions: ["thor"], maxPlayers: 4 }, range)).toEqual({ pace: "fast", expansions: ["thor"], maxPlayers: 4 })
  })

  it("never says a speed in a ranked search", () => {
    expect(criteriaOf("ranked", { pace: "fast", expansions: [], maxPlayers: 3 }, range)).toEqual({ maxPlayers: 3 })
  })
})
