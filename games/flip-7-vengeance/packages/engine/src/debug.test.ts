import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { numberValues } from "./scoring"
import { deckTitles, discardTitles, hit, layout, lineTitles, newState, problems, seedOf, statusOf, stay, waiting } from "./test-utils"
import { cardType } from "./catalogue"
import type { State } from "./types"

// The debug panel is for development: `turn` and `over` play for the players the game waits for, the others rig the draw pile or the line of
// the player whose turn it is, between two plays only (Flip 7's commands, and one for each card of this game that acts).

const commands = GAME.debug!
const run = (name: string, state: State): State => commands[name]!(state)

const ON_TOP = [
  ["zeroOnTop", "zero"],
  ["unlucky7OnTop", "unlucky-7"],
  ["lucky13OnTop", "lucky-13"],
  ["justOneMoreOnTop", "just-one-more"],
  ["flipFourOnTop", "flip-four"],
  ["swapOnTop", "swap"],
  ["stealOnTop", "steal"],
  ["discardOnTop", "discard"],
  ["divideOnTop", "divide-2"],
] as const

describe("the debug commands", () => {
  it("offers the shared commands and its own", () => {
    expect(Object.keys(commands).sort()).toEqual(["bustOnTop", "flip7", "over", "turn", ...ON_TOP.map(([name]) => name)].sort())
  })

  describe("turn", () => {
    it("plays the current turn out: the player stays, and the next player is waited for", () => {
      const state = run("turn", layout({ lines: { ana: ["number-9"] } }))
      expect(statusOf(state, "ana")).toBe("stayed")
      expect(waiting(state)).toBe("bob")
    })

    it("plays through the choice of a card the player just drew", () => {
      const drawn = hit(layout({ lines: { ana: ["number-9"] }, deck: ["minus-4"] }), "ana")
      const state = run("turn", drawn)
      expect(lineTitles(state, "bob")).toEqual(["minus-4"])
    })

    it("stops when the round is over, and does not deal the next one", () => {
      const last = layout({ lines: { ana: ["number-9"], bob: ["number-4"], cleo: ["number-3"] }, status: { bob: "stayed", cleo: "stayed" } })
      const state = run("turn", last)
      expect(state.rounds).toEqual([[9, 4, 3]])
      expect(waiting(state)).toBe("ana")
    })

    it("changes nothing once the game is over", () => {
      const over = run("over", newState(3, seedOf(2)))
      expect(run("turn", over)).toEqual(over)
    })
  })

  describe("over", () => {
    it("plays the game to the end, the deals between the rounds included", () => {
      const state = run("over", newState(5, seedOf(3)))
      expect(GAME.isOver(state)).toBe(true)
      expect(state.rounds.length).toBeGreaterThan(1)
      expect(problems(state)).toEqual([])
    })
  })

  describe("the cards put on top of the draw pile", () => {
    it("bustOnTop: a number the player holds, so that a hit busts", () => {
      const state = run("bustOnTop", layout({ lines: { ana: ["number-4", "number-8"] }, deck: ["number-1", "number-2"] }))
      expect(["number-4", "number-8"]).toContain(deckTitles(state)[0])
      expect(problems(state)).toEqual([])
      expect(statusOf(hit(state, "ana"), "ana")).toBe("busted")
    })

    it("bustOnTop: a third 13 for a line with the Lucky 13 and another 13", () => {
      const state = run("bustOnTop", layout({ lines: { ana: ["lucky-13", "number-13"] }, deck: ["number-1"] }))
      expect(deckTitles(state)[0]).toBe("number-13")
      expect(statusOf(hit(state, "ana"), "ana")).toBe("busted")
    })

    it("bustOnTop: does nothing for a player with no number", () => {
      const state = layout({ lines: { ana: ["minus-2"] }, deck: ["number-1", "number-2"] })
      expect(run("bustOnTop", state)).toEqual(state)
    })

    it.each(ON_TOP)("%s: the next card is the %s, taken from the pile", (command, face) => {
      const before = layout({ deck: ["number-1", "number-2"] })
      const state = run(command, before)
      expect(deckTitles(state)[0]).toBe(face)
      expect(state.deck).toHaveLength(before.deck.length)
      expect(problems(state)).toEqual([])
    })

    it("takes the card from the discard pile when the draw pile has none", () => {
      const state = layout({ deck: ["number-1"], discard: ["steal", "number-2"], rest: "away" })
      const rigged = run("stealOnTop", state)
      expect(deckTitles(rigged)).toEqual(["steal", "number-1"])
      expect(discardTitles(rigged)).toEqual(["number-2"])
    })

    it("changes nothing when there is no such card anywhere to move", () => {
      const state = layout({ deck: ["number-1"], rest: "away" })
      expect(run("stealOnTop", state)).toEqual(state)
    })
  })

  describe("flip7", () => {
    it("gives the player six Number cards and puts a seventh on top: a hit makes the Flip 7", () => {
      const state = run("flip7", layout({ lines: { ana: ["number-3", "zero"] }, deck: ["number-1"] }))
      expect(numberValues(lineTitles(state, "ana").map(cardType))).toHaveLength(6)
      expect(lineTitles(state, "ana").slice(0, 2)).toEqual(["number-3", "zero"])
      expect(problems(state)).toEqual([])
      const done = hit(state, "ana")
      expect(done.stats[0]).toEqual({ busts: 0, flip7: 1 })
      expect(done.rounds[0]![0]).toBeGreaterThanOrEqual(15)
    })

    it("only needs the top card when the player holds six Number cards already", () => {
      const state = layout({ lines: { ana: ["number-1", "number-2", "number-3", "number-4", "number-5", "number-6"] }, deck: ["number-7"] })
      const rigged = run("flip7", state)
      expect(lineTitles(rigged, "ana")).toEqual(lineTitles(state, "ana"))
      expect(deckTitles(rigged)[0]).not.toMatch(/^number-[1-6]$/)
    })
  })

  describe("a rigging command", () => {
    const riggers = ["bustOnTop", "flip7", ...ON_TOP.map(([name]) => name)]

    it.each(riggers)("%s changes nothing while a player is choosing", (command) => {
      const drawn = hit(layout({ lines: { ana: ["number-3"] }, deck: ["minus-4"] }), "ana")
      expect(run(command, drawn)).toEqual(drawn)
    })

    it.each(riggers)("%s changes nothing between two rounds", (command) => {
      const between = stay(stay(stay(layout({ lines: { ana: ["number-5"], bob: ["number-6"], cleo: ["number-7"] } }), "ana"), "bob"), "cleo")
      expect(run(command, between)).toEqual(between)
    })
  })
})
