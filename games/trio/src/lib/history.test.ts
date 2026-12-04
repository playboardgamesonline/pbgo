import type { TrioEvent } from "@trio/engine"
import { describe, expect, it } from "vitest"
import { actorsOf, goalWords, type HistoryContext, sentenceOf } from "./history"
import { WORD_FIELDS } from "./words"

// The words are the keys themselves here, with their placeholders, so that a sentence says which word it used and how it was filled
const words = Object.fromEntries(WORD_FIELDS.map((field) => [field, `${field}{player}{number}`])) as HistoryContext["words"]
const context: HistoryContext = { words, nickname: (id) => id.toUpperCase() }

describe("the sentences of the history", () => {
  it("say where a card was revealed from, the middle, an end of another player's hand or of the player's own, and never its number (reading 4)", () => {
    expect(sentenceOf({ kind: "reveal", by: "ana", from: { place: 4 } }, context)).toBe("eventMiddle{player}{number}")
    expect(sentenceOf({ kind: "reveal", by: "ana", from: { player: "ben", end: "lowest" } }, context)).toBe("eventLowestBEN{number}")
    expect(sentenceOf({ kind: "reveal", by: "ana", from: { player: "ben", end: "highest" } }, context)).toBe("eventHighestBEN{number}")
    expect(sentenceOf({ kind: "reveal", by: "ana", from: { player: "ana", end: "lowest" } }, context)).toMatch(/^eventOwnLowest/)
    expect(sentenceOf({ kind: "reveal", by: "ana", from: { player: "ana", end: "highest" } }, context)).toMatch(/^eventOwnHighest/)
  })

  it("say the first player, a turn that failed, the trio won with its number, and the end with the goal reached", () => {
    expect(sentenceOf({ kind: "start", first: "ana" }, context)).toMatch(/^eventStart/)
    expect(sentenceOf({ kind: "miss", by: "ana" }, context)).toMatch(/^eventMiss/)
    expect(sentenceOf({ kind: "trio", by: "ana", number: 7 }, context)).toBe("eventTrio{player}7")
    expect(sentenceOf({ kind: "end", winner: "ana", goal: "trios" }, context)).toMatch(/^eventEnd.* · goalTrios/)
    expect(sentenceOf({ kind: "end", winner: "ana", goal: "connected" }, context)).toMatch(/· goalConnected/)
    expect(sentenceOf({ kind: "end", winner: "ana", goal: "sevens" }, context)).toMatch(/· goalSevens/)
  })

  it("name each goal with its own word", () => {
    expect([goalWords("trios", words), goalWords("connected", words), goalWords("sevens", words)].map((word) => word.replace(/\{.*$/, ""))).toEqual(["goalTrios", "goalConnected", "goalSevens"])
  })
})

describe("whose line of the history an event is", () => {
  it("is the player who plays first, then the player who revealed, then the winner", () => {
    const events: TrioEvent[] = [
      { kind: "start", first: "cy" },
      { kind: "reveal", by: "cy", from: { place: 0 } },
      { kind: "reveal", by: "cy", from: { player: "ana", end: "lowest" } },
      { kind: "miss", by: "cy" },
      { kind: "reveal", by: "ana", from: { player: "ana", end: "lowest" } },
      { kind: "trio", by: "ana", number: 3 },
      { kind: "end", winner: "ana", goal: "sevens" },
    ]
    expect(actorsOf(events)).toEqual(["cy", "cy", "cy", "cy", "ana", "ana", "ana"])
  })
})
