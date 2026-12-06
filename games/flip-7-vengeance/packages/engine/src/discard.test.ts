import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { type Layout, cardIn, discardTitles, hit, kinds, layout, lineTitles, phaseOf, problems, refusal, remove, viewOf, waiting } from "./test-utils"

// "Discard" (booklet page 10): force any player to discard one card, you decide which one. The player who flipped it chooses a player who has
// not busted, themselves included (p. 9), and any card of that player's line, a Special Number or a Modifier card included (pp. 10, 12).

/** ana hits a Discard; the lines are the test's. */
const holding = (spec: Layout) => hit(layout({ ...spec, deck: ["discard", ...(spec.deck ?? [])] }), "ana")

describe("a Discard", () => {
  it("asks the player who flipped it for any card of a line that has not busted, their own included (pp. 9–10)", () => {
    const state = holding({ lines: { ana: ["number-2"], bob: ["number-4", "minus-6"], cleo: ["number-9", "number-9"] }, status: { cleo: "busted" } })
    const phase = phaseOf(state, "discard")
    expect(phase).toMatchObject({ player: "ana", card: { type: "discard" } })
    expect(phase.cards).toEqual([cardIn(state, "ana", "number-2"), cardIn(state, "bob", "number-4"), cardIn(state, "bob", "minus-6")])
    expect(waiting(state)).toBe("ana")
  })

  it("sends the card chosen to the discard pile, the Discard on top of it (p. 10)", () => {
    const state = holding({ lines: { ana: ["number-2"], bob: ["number-4", "minus-6"] } })
    const result = step(state, { type: "discard", playerId: "ana", card: cardIn(state, "bob", "number-4") })
    expect(lineTitles(result.state, "bob")).toEqual(["minus-6"])
    expect(discardTitles(result.state).slice(0, 2)).toEqual(["discard", "number-4"])
    expect(kinds(result)).toEqual(["remove"])
    expect(result.events[0]!.event).toMatchObject({ kind: "remove", by: "ana", from: "bob", card: { type: "number-4" } })
    expect(waiting(result.state)).toBe("bob")
    expect(problems(result.state)).toEqual([])
  })

  it("can take a Special Number card away, and its effect with it: without The Zero its player may stay again (p. 8)", () => {
    const state = holding({ lines: { ana: ["number-2"], bob: ["zero", "number-12"] } })
    const freed = remove(state, "ana", cardIn(state, "bob", "zero"))
    expect(lineTitles(freed, "bob")).toEqual(["number-12"])
    expect(viewOf(freed, null).phase).toEqual({ kind: "turn", player: "bob", canStay: true })
  })

  it("can empty a line: its player hits at their next turn", () => {
    const state = holding({ lines: { ana: ["number-2"], bob: ["number-4"] } })
    const emptied = remove(state, "ana", cardIn(state, "bob", "number-4"))
    expect(viewOf(emptied, null).phase).toEqual({ kind: "turn", player: "bob", canStay: false })
  })

  it("refuses a card of a busted line or of nowhere (INVALID_CHOICE), and anybody else (NOT_YOUR_TURN)", () => {
    const state = holding({ lines: { ana: ["number-2"], bob: ["number-4", "number-4"], cleo: ["number-1", "number-3"] }, status: { bob: "busted" } })
    expect(refusal(() => remove(state, "ana", cardIn(state, "bob", "number-4")))).toBe("INVALID_CHOICE")
    expect(refusal(() => remove(state, "ana", state.deck[0]!))).toBe("INVALID_CHOICE")
    expect(refusal(() => step(state, { type: "discard", playerId: "ana", cards: [1] } as never))).toBe("INVALID_CHOICE")
    expect(refusal(() => remove(state, "cleo", cardIn(state, "cleo", "number-1")))).toBe("NOT_YOUR_TURN")
  })

  it("sends the only card on the table away with nothing to choose, and is discarded with no effect when there is none (p. 11)", () => {
    const only = holding({ lines: { bob: ["number-4"] } })
    expect(lineTitles(only, "bob")).toEqual([])
    expect(discardTitles(only).slice(0, 2)).toEqual(["discard", "number-4"])
    const none = holding({})
    expect(discardTitles(none)[0]).toBe("discard")
    expect(waiting(none)).toBe("bob")
  })
})
