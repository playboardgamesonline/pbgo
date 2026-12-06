import { describe, expect, it } from "vitest"
import { close, open } from "./machine"
import { startRound } from "./round"
import { decisionOf, give, kinds, layout, lineTitles, problems, statusOf, waiting } from "./test-utils"
import type { State } from "./types"

// "Playing a round" (booklet pages 4 and 5): starting with the player on their left and going clockwise, the Dealer gives each player a face up
// card. An Action or Modifier card dealt is resolved at once, so some players may have several cards and others none.

/** A table between two rounds, whose next round is dealt from the top of the draw pile. */
function dealt(spec: Parameters<typeof layout>[0]) {
  const ctx = open(layout({ ...spec, stack: [] }))
  startRound(ctx)
  return close(ctx)
}

describe("the opening deal", () => {
  it("gives one card face up to each player, the player on the Dealer's left first, the Dealer last (p. 4)", () => {
    const result = dealt({ dealer: "bob", deck: ["number-4", "number-9", "number-2"] })
    expect(lineTitles(result.state, "cleo")).toEqual(["number-4"])
    expect(lineTitles(result.state, "ana")).toEqual(["number-9"])
    expect(lineTitles(result.state, "bob")).toEqual(["number-2"])
    expect(kinds(result)).toEqual(["round", "draw", "draw", "draw"])
    expect(result.events.filter(({ event }) => event.kind === "draw").every(({ event }) => event.kind === "draw" && event.how === "deal")).toBe(true)
    // then the Dealer offers the player on their left to hit or stay (p. 5, open point 3)
    expect(waiting(result.state)).toBe("cleo")
    expect(problems(result.state)).toEqual([])
  })

  it("says which round it is and who deals it", () => {
    const result = dealt({ dealer: "ana", deck: ["number-1", "number-2", "number-3"], rounds: [[10, 20, 30]] })
    expect(result.events[0]!.event).toEqual({ kind: "round", number: 2, dealer: "ana" })
  })

  it("stops on a Modifier card dealt: the player who got it plays it at once, then the deal goes on (p. 5)", () => {
    const paused = dealt({ dealer: "cleo", deck: ["minus-4", "number-9", "number-2"] }).state
    expect(waiting(paused)).toBe("ana")
    expect(decisionOf(paused)).toMatchObject({ player: "ana", card: { type: "minus-4" }, targets: ["ana", "bob", "cleo"] })
    const played = give(paused, "ana", "bob")
    // a player whose card was a Modifier played elsewhere is not dealt another: the deal gave them their card
    expect(lineTitles(played, "ana")).toEqual([])
    expect(lineTitles(played, "bob")).toEqual(["minus-4", "number-9"])
    expect(lineTitles(played, "cleo")).toEqual(["number-2"])
    expect(waiting(played)).toBe("ana")
    expect(problems(played)).toEqual([])
  })

  it("leaves some players with several cards and others with none (p. 5)", () => {
    const paused = dealt({ dealer: "cleo", deck: ["minus-2", "number-5", "number-6"] }).state
    const played = give(paused, "ana", "cleo")
    expect(lineTitles(played, "ana")).toEqual([])
    expect(lineTitles(played, "cleo")).toEqual(["minus-2", "number-6"])
    expect(statusOf(played, "ana")).toBe("active")
  })

  it("gives no card to a player who is out of the round when the deal reaches them (open point 2)", () => {
    // a deal half way, rigged: ana was dealt a −6 she is playing, and bob has busted before the deal reached him
    const state: State = layout({
      dealer: "cleo",
      lines: { ana: ["number-3"], bob: ["number-5", "number-5"] },
      status: { bob: "busted" },
      stack: [
        { kind: "deal", given: 1 },
        { kind: "resolve", player: "ana", card: "minus-6" },
      ],
      deck: ["number-8", "number-9"],
    })
    const resumed = give(state, "ana", "ana")
    // the deal resumes where it was: bob is skipped, cleo gets the next card, then the turn of the player on the Dealer's left
    expect(lineTitles(resumed, "bob")).toEqual(["number-5", "number-5"])
    expect(lineTitles(resumed, "cleo")).toEqual(["number-8"])
    expect(waiting(resumed)).toBe("ana")
    expect(problems(resumed)).toEqual([])
  })
})
