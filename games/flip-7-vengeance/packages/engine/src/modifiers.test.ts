import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { decisionOf, give, hit, kinds, layout, lineTitles, problems, refusal, statusOf, stay, viewOf, waiting } from "./test-utils"

// "Modifier cards" (booklet pages 11 and 12): you may play a Modifier card on any player who hasn't busted, including those who have chosen to
// stay. If you are the only player who hasn't busted, you must keep it. It lowers the sum of that player's Number cards at the end of the round.

describe("a Modifier card flipped", () => {
  it("is resolved at once by the player who flipped it, who chooses a player who has not busted, themselves included (pp. 5, 11)", () => {
    const state = hit(layout({ deck: ["minus-6"] }), "ana")
    expect(waiting(state)).toBe("ana")
    expect(decisionOf(state)).toMatchObject({ player: "ana", card: { type: "minus-6" }, targets: ["ana", "bob", "cleo"] })
    expect(problems(state)).toEqual([])
  })

  it("goes into the line of the player it is played on, and counts at the end of the round (pp. 5, 12)", () => {
    const drawn = hit(layout({ lines: { bob: ["number-10", "number-8"] }, deck: ["minus-6"] }), "ana")
    const result = step(drawn, { type: "target", playerId: "ana", target: "bob" })
    expect(lineTitles(result.state, "bob")).toEqual(["number-10", "number-8", "minus-6"])
    expect(lineTitles(result.state, "ana")).toEqual([])
    expect(kinds(result)).toEqual(["play"])
    expect(result.events[0]!.event).toMatchObject({ kind: "play", by: "ana", target: "bob", card: { type: "minus-6" } })
    expect(viewOf(result.state, null).players[1]!.score).toBe(12)
    // the hit that flipped it ends ana's turn
    expect(waiting(result.state)).toBe("bob")
  })

  it("reaches a player who has stayed (p. 11)", () => {
    let state = stay(layout({ lines: { ana: ["number-12"] }, deck: ["divide-2"] }), "ana")
    state = give(hit(state, "bob"), "bob", "ana")
    expect(lineTitles(state, "ana")).toEqual(["number-12", "divide-2"])
    expect(viewOf(state, null).players[0]!.score).toBe(6)
  })

  it("never reaches a player who has busted (p. 11)", () => {
    const state = hit(layout({ lines: { bob: ["number-5", "number-5"] }, status: { bob: "busted" }, deck: ["minus-2"] }), "ana")
    expect(decisionOf(state).targets).toEqual(["ana", "cleo"])
    expect(refusal(() => give(state, "ana", "bob"))).toBe("INVALID_TARGET")
    expect(refusal(() => give(state, "ana", "stranger"))).toBe("INVALID_TARGET")
    expect(refusal(() => step(state, { type: "target", playerId: "ana", target: 3 } as never))).toBe("INVALID_TARGET")
  })

  it("stays with the only player who has not busted, with nothing to choose (p. 11)", () => {
    const state = hit(
      layout({ lines: { bob: ["number-5", "number-5"], cleo: ["number-2", "number-2"] }, status: { bob: "busted", cleo: "busted" }, deck: ["minus-8", "number-1"] }),
      "ana",
    )
    expect(lineTitles(state, "ana")).toEqual(["minus-8"])
    expect(statusOf(state, "ana")).toBe("active")
    expect(waiting(state)).toBe("ana")
  })

  it("never busts a player, however many they hold, and is no Number card for a Flip 7 (p. 12)", () => {
    const state = give(hit(layout({ lines: { ana: ["minus-2", "minus-4", "number-1", "number-2", "number-3", "number-4", "number-5", "number-6"] }, deck: ["minus-10"] }), "ana"), "ana", "ana")
    expect(statusOf(state, "ana")).toBe("active")
    expect(state.rounds).toEqual([])
    expect(problems(state)).toEqual([])
  })

  it("is only played by the player who holds it", () => {
    const state = hit(layout({ deck: ["minus-6"] }), "ana")
    expect(refusal(() => give(state, "bob", "ana"))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => hit(state, "ana"))).toBe("INVALID_ACTION")
  })
})
