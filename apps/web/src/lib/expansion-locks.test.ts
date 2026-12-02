import { describe, expect, it } from "vitest"
import { ageRefusalOf, lockUnplayed, NOT_PLAYED_YET } from "./expansion-locks"
import type { Expansion } from "./game-activity"

const expansion = (id: string, locked?: Expansion["locked"]): Expansion => ({
  id,
  name: id,
  description: null,
  players: null,
  duration: null,
  complexity: null,
  age: null,
  categories: [],
  coverUrl: null,
  coverRatio: null,
  boxUrl: null,
  boxRatio: null,
  ...(locked ? { locked } : {}),
})

describe("lockUnplayed", () => {
  it("locks, Coming soon, an expansion that is no key of the options of the game's engine, and leaves the ones it plays as they are", () => {
    const played = expansion("played-expansion")
    const [kept, locked] = lockUnplayed([played, expansion("hanabi-black-powder")], ["played-expansion", "clue-notes"])
    expect(kept).toBe(played)
    expect(locked?.locked).toEqual({ reason: "Coming soon", kind: NOT_PLAYED_YET.kind })
  })

  it("locks every expansion of a game whose engine plays none (Hanabi: one option, the aid, and three expansions in the catalog)", () => {
    const locked = lockUnplayed([expansion("hanabi-5-flamboyants"), expansion("hanabi-avalanche-of-colors"), expansion("hanabi-black-powder")], ["clue-notes"])
    expect(locked.map((one) => one.locked?.reason)).toEqual(["Coming soon", "Coming soon", "Coming soon"])
  })

  it("puts its lock in the place of a lock for the age: an expansion that cannot be played asks no age", () => {
    const [locked] = lockUnplayed([expansion("adults-only", { reason: "Sign in to play it", kind: "sign-in" })], [])
    expect(locked?.locked).toEqual({ reason: "Coming soon", kind: NOT_PLAYED_YET.kind })
  })

  it("keeps the lock for the age of an expansion that the engine plays", () => {
    const aged = expansion("adults-only", { reason: "Add your date of birth to play it", kind: "date" })
    expect(lockUnplayed([aged], ["adults-only"])).toEqual([aged])
  })

  it("leaves the expansions of a game with no engine as they are: its whole page says Coming soon", () => {
    const expansions = [expansion("bang-high-noon"), expansion("bang-legends")]
    expect(lockUnplayed(expansions, null)).toEqual(expansions)
  })
})

describe("ageRefusalOf", () => {
  it("is the refusal of a lock for the age, which the page asks the visitor about", () => {
    expect(ageRefusalOf("sign-in")).toBe("sign-in")
    expect(ageRefusalOf("date")).toBe("date")
    expect(ageRefusalOf("too-young")).toBe("too-young")
  })

  it("is nothing for an expansion that the engine does not play, or a lock with no kind: a press on its card asks nothing", () => {
    expect(ageRefusalOf(NOT_PLAYED_YET.kind)).toBeNull()
    expect(ageRefusalOf(undefined)).toBeNull()
  })
})
