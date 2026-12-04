import { GAME } from "@trio/engine"
import { describe, expect, it } from "vitest"
import { WORD_FIELDS } from "../../lib/words"
import { playOut, tableOf } from "./table.test-utils"
import { handAction, modeWords, placeAction, pressableHands, pressablePlaces, promptOf, revealing } from "./turn"

// The words are the keys themselves here, with their placeholder, so that a prompt says which word it used and how it was filled
const words = Object.fromEntries(WORD_FIELDS.map((field) => [field, `${field}:{number}`])) as Parameters<typeof promptOf>[1]

/** Three players, the first to play: their hand, a hand of nothing at all for the second, and the middle */
const table = () => tableOf({ hands: [[1, 4, 4, 9], [], [2, 12]], middle: [5, 6, 7] })

describe("what the viewer can reveal", () => {
  it("is every face-down card of the middle and both ends of every hand that holds a card, their own included, on their turn (leaflet pp. 3–4)", () => {
    const view = GAME.view(table(), "p0")
    expect(revealing(view)).toBe(true)
    expect(pressablePlaces(view)).toEqual(view.middle.map((_, place) => place))
    // a hand with no card cannot be chosen (FAQ 7)
    expect(pressableHands(view)).toEqual(["p0", "p2"])
  })

  it("leaves out a card of the middle once it is face up in the turn, and a place whose card was won", () => {
    const { state } = playOut(table(), [{ place: 0 }])
    const view = GAME.view(state, "p0")
    expect(pressablePlaces(view)).not.toContain(0)
    const won = playOut(tableOf({ hands: [[3, 3], [], [2]], middle: [3, 8] }), [{ place: 0 }, { target: "p0", end: "lowest" }, { target: "p0", end: "lowest" }])
    // the trio of 3s is won: its place of the middle stays empty, and the turn is the next player's
    expect(GAME.view(won.state, "p1").middle[0]).toBeNull()
    expect(pressablePlaces(GAME.view(won.state, "p1"))).not.toContain(0)
  })

  it("is nothing off the viewer's turn, for a spectator, once the game is over, or while a move is on its way or still playing out", () => {
    expect(pressablePlaces(GAME.view(table(), "p2"))).toEqual([])
    expect(pressableHands(GAME.view(table(), null))).toEqual([])
    expect(pressablePlaces(GAME.view(table(), "p0"), true)).toEqual([])
    expect(revealing(GAME.view(table(), "p0"), true)).toBe(false)
    const over = GAME.debug!.over!(table())
    expect(revealing(GAME.view(over, "p0"))).toBe(false)
  })

  it("is sent as the engine's action: a place, or a player and an end", () => {
    expect(placeAction(3)).toEqual({ type: "reveal", place: 3 })
    expect(handAction("p2", "highest")).toEqual({ type: "reveal", target: "p2", end: "highest" })
  })
})

describe("what the ticker tells the viewer", () => {
  it("is to reveal a first card, then another of the number on show, then the last one", () => {
    expect(promptOf(GAME.view(table(), "p0"), words)).toBe("pickFirst:{number}")
    const one = playOut(table(), [{ target: "p0", end: "highest" }])
    expect(promptOf(GAME.view(one.state, "p0"), words)).toBe("pickSecond:9")
    const two = playOut(tableOf({ hands: [[4, 4, 9], [], [2]], middle: [5] }), [{ target: "p0", end: "lowest" }, { target: "p0", end: "lowest" }])
    expect(promptOf(GAME.view(two.state, "p0"), words)).toBe("pickThird:4")
  })

  it("is nothing for another player, nor while a move is on its way", () => {
    expect(promptOf(GAME.view(table(), "p1"), words)).toBeNull()
    expect(promptOf(GAME.view(table(), "p0"), words, true)).toBeNull()
  })

  it("says the mode of the table and its goal", () => {
    expect(modeWords(GAME.view(table(), "p0"), words)).toMatch(/^modeSimple/)
    expect(modeWords(GAME.view(tableOf({ hands: [[1], [2], [3]], middle: [4], spicy: true }), "p0"), words)).toMatch(/^modeSpicy/)
  })
})
