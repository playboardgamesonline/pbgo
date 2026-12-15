import { describe, expect, it } from "vitest"
import { AIDS_KEY, aidsOffOf, cleanAidsOff, isAidOn, sameAidsOff, withAid } from "./aids"

describe("the aids a member switched off", () => {
  it("reads none from an account that never chose, and keeps the difference with an empty choice", () => {
    expect(aidsOffOf({ user_metadata: {} })).toBeNull()
    expect(aidsOffOf({ user_metadata: { [AIDS_KEY]: {} } })).toEqual({})
    expect(aidsOffOf({ user_metadata: { [AIDS_KEY]: { courtisans: ["card-powers"] } } })).toEqual({ courtisans: ["card-powers"] })
  })

  it("cleans what anyone could have written", () => {
    expect(cleanAidsOff("nope")).toEqual({})
    expect(cleanAidsOff(["card-powers"])).toEqual({})
    expect(cleanAidsOff({ Courtisans: ["card-powers"], hanabi: ["clue-notes", "clue-notes", 3, "Bad Id"], trio: [], odin: "card-powers" })).toEqual({ hanabi: ["clue-notes"] })
  })

  it("switches one aid of one game, the others untouched", () => {
    const off = withAid(null, "courtisans", "card-powers", false)
    expect(off).toEqual({ courtisans: ["card-powers"] })
    expect(isAidOn(off, "courtisans", "card-powers")).toBe(false)
    expect(isAidOn(off, "skull-king", "card-powers")).toBe(true)
    expect(withAid(off, "courtisans", "card-powers", false)).toEqual(off)
    const both = withAid(off, "love-letter", "guess-hints", false)
    expect(withAid(both, "courtisans", "card-powers", true)).toEqual({ "love-letter": ["guess-hints"] })
  })

  it("compares two choices whatever their order", () => {
    expect(sameAidsOff({ a: ["x", "y"], b: ["z"] }, { b: ["z"], a: ["y", "x"] })).toBe(true)
    expect(sameAidsOff({ a: ["x"] }, {})).toBe(false)
    expect(sameAidsOff(null, {})).toBe(true)
  })
})
