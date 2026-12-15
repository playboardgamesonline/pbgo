import { describe, expect, it } from "vitest"
import { AIDS_KEY, aidsOffOf, cleanAidsOff, isAidOn, sameAidsOff, withAid } from "./aids"

describe("the aids a member switched off", () => {
  it("reads none from an account that never chose, and keeps the difference with an empty choice", () => {
    expect(aidsOffOf({ user_metadata: {} })).toBeNull()
    expect(aidsOffOf({ user_metadata: { [AIDS_KEY]: [] } })).toEqual([])
    expect(aidsOffOf({ user_metadata: { [AIDS_KEY]: ["card-powers"] } })).toEqual(["card-powers"])
  })

  it("cleans what anyone could have written", () => {
    expect(cleanAidsOff("nope")).toEqual([])
    expect(cleanAidsOff({ courtisans: ["card-powers"] })).toEqual([])
    expect(cleanAidsOff(["clue-notes", "clue-notes", 3, "Bad Id"])).toEqual(["clue-notes"])
  })

  it("switches one aid for every game, the others untouched", () => {
    const off = withAid(null, "card-powers", false)
    expect(off).toEqual(["card-powers"])
    expect(isAidOn(off, "card-powers")).toBe(false)
    expect(isAidOn(off, "clue-notes")).toBe(true)
    expect(withAid(off, "card-powers", false)).toEqual(off)
    expect(withAid(withAid(off, "guess-hints", false), "card-powers", true)).toEqual(["guess-hints"])
  })

  it("compares two choices whatever their order", () => {
    expect(sameAidsOff(["x", "y"], ["y", "x"])).toBe(true)
    expect(sameAidsOff(["x"], [])).toBe(false)
    expect(sameAidsOff(null, [])).toBe(true)
  })
})
