import { describe, expect, it } from "vitest"
import type { TimeBombEvent } from "@time-bomb/engine"
import { MISSING_CATALOG } from "./catalog"
import { actorsOf, sentenceOf } from "./history"
import { type Vocabulary, WORD_FIELDS } from "./words"

// The history of the ticker tells each event of the log in the words of the game's Sanity, without who did it (the ticker heads each turn with the player's name). These words are made up for the test: the real ones are the seed's.
const words = Object.fromEntries(WORD_FIELDS.map((field) => [field, `<${field}>`])) as Vocabulary
words.eventCut = "cuts a wire of {target}: {wire}"
words.eventRound = "round {number}: {wires} each"
words.teamWins = "victory for the {team}"
const context = {
  words,
  teams: { sherlock: "Sherlock team", moriarty: "Moriarty team" },
  wireNames: { safe: "Safe wire", defusing: "Defusing wire", bomb: "Bomb" },
  nickname: (id: string) => ({ a: "Ada", b: "Ben" })[id] ?? id,
}

describe("the sentence of each event", () => {
  it("tells a cut with whose wire it was and what it was", () => {
    expect(sentenceOf({ kind: "cut", by: "a", from: "b", position: 2, wire: { id: 9, type: "defusing" } }, context)).toBe("cuts a wire of Ben: Defusing wire")
  })

  it("tells a round dealt with the wires each player gets", () => {
    expect(sentenceOf({ kind: "round", number: 2, wires: 4, holder: "b" }, context)).toBe("round 2: 4 each")
  })

  it("tells the viewer that they looked at their role and their wires, without what they saw (the screen keeps it in view), and leaves out the others' looking, which says nothing the table does not know", () => {
    expect(sentenceOf({ kind: "role", player: "a", role: { id: 3, team: "moriarty", face: 2 } }, context)).toBe("<eventRole>")
    expect(sentenceOf({ kind: "role", player: "b" }, context)).toBeNull()
    expect(sentenceOf({ kind: "look", player: "a", dealt: { safe: 3, defusing: 1, bomb: 1 } }, context)).toBe("<eventLook>")
    expect(sentenceOf({ kind: "look", player: "b" }, context)).toBeNull()
  })

  it("tells the end: everything turned face up, the team that won and how", () => {
    expect(sentenceOf({ kind: "reveal", roles: [], aside: null, wires: [] }, context)).toBe("<eventReveal>")
    expect(sentenceOf({ kind: "over", winner: "sherlock", how: "defused", winners: ["a"] }, context)).toBe("victory for the Sherlock team · <endDefused>")
    expect(sentenceOf({ kind: "over", winner: "moriarty", how: "exploded", winners: ["b"] }, context)).toBe("victory for the Moriarty team · <endExploded>")
    expect(sentenceOf({ kind: "over", winner: "moriarty", how: "time", winners: ["b"] }, context)).toBe("victory for the Moriarty team · <endTime>")
  })

  it("reads [missing: <key>] for a word Sanity does not have, never a word of the code", () => {
    const missing = { ...context, words: MISSING_CATALOG.words }
    expect(sentenceOf({ kind: "round", number: 1, wires: 5, holder: "a" }, missing)).toBe("[missing: eventRound]")
    expect(sentenceOf({ kind: "cut", by: "a", from: "b", position: 0, wire: { id: 1, type: "safe" } }, missing)).toBe("[missing: eventCut]")
  })
})

describe("who each event is the doing of", () => {
  it("is the player who cut, the player who looks, and the holder who begins a round; the end goes to the player whose cut set it off", () => {
    const events: TimeBombEvent[] = [
      { kind: "role", player: "a" },
      { kind: "round", number: 1, wires: 5, holder: "b" },
      { kind: "look", player: "a" },
      { kind: "cut", by: "b", from: "a", position: 0, wire: { id: 1, type: "bomb" } },
      { kind: "reveal", roles: [], aside: null, wires: [] },
      { kind: "over", winner: "moriarty", how: "exploded", winners: ["b"] },
    ]
    expect(actorsOf(events)).toEqual(["a", "b", "a", "b", "b", "b"])
  })
})
