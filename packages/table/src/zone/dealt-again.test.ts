import { describe, expect, it } from "vitest"
import { dealtAgain, NEVER_DEALT, zoneKey } from "./dealt-again"

describe("a card that a new round deals to the hand it was in", () => {
  it("is drawn anew, each time it is dealt", () => {
    const once = dealtAgain(NEVER_DEALT, ["a", 7])
    const twice = dealtAgain(once, ["a"])
    expect(new Set([zoneKey("a", NEVER_DEALT), zoneKey("a", once), zoneKey("a", twice)]).size).toBe(3)
    expect(zoneKey(7, twice)).toBe(zoneKey(7, once))
  })

  it("leaves alone the cards that were not dealt", () => {
    expect(dealtAgain(NEVER_DEALT, [])).toBe(NEVER_DEALT)
    expect(zoneKey("b", dealtAgain(NEVER_DEALT, ["a"]))).toBe("b")
  })
})
