import { describe, expect, it } from "vitest"
import { CONNECTED, type CardNumber } from "./catalogue"
import { GAME } from "./game"
import { results } from "./results"
import type { State } from "./types"
import { fromHand, fromPlace, kinds, layout, refusal, revealPlace, trioNumbersOf, turnOf, waiting } from "./test-utils"

/**
 * A table where Ana has won `won` and the three cards of `next` lie face down in the middle, at places 0 to 2: three reveals take that trio. The other cards
 * named are there so that nobody else is ever short of a card.
 */
function onTheVerge(won: readonly CardNumber[], next: CardNumber, spicy = false): State {
  const spare: CardNumber = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12].find((n) => n !== next && !won.includes(n as CardNumber)) as CardNumber
  return layout({ spicy, turn: "ana", won: { ana: won }, hands: { ana: [], bob: [spare], cleo: [] }, middle: [next, next, next] })
}

/** Ana takes the trio of the middle. */
function takeIt(state: State) {
  return revealPlace(fromPlace(fromPlace(state, "ana", 0), "ana", 1), "ana", 2)
}

describe("the Simple mode (leaflet pp. 1, 5)", () => {
  it("is won with any three trios, won in any order of their numbers, at once with the third (FAQ 8)", () => {
    for (const [won, next] of [[[12, 1], 6], [[3, 11], 2], [[9, 4], 10]] as [CardNumber[], CardNumber][]) {
      const result = takeIt(onTheVerge(won, next))
      expect(kinds(result)).toEqual(["reveal", "trio", "end"])
      expect(result.events.at(-1)).toEqual({ event: { kind: "end", winner: "ana", goal: "trios" } })
      expect(GAME.isOver(result.state)).toBe(true)
      expect(waiting(result.state)).toEqual([])
    }
  })

  it("is not won with two trios: the turn passes", () => {
    const result = takeIt(onTheVerge([4], 9))
    expect(kinds(result)).toEqual(["reveal", "trio"])
    expect(GAME.isOver(result.state)).toBe(false)
    expect(turnOf(result.state)).toBe("bob")
  })

  it("is won with the 7 trio, even as a player's first trio ('which triumphs over everything else', p. 5)", () => {
    const result = takeIt(onTheVerge([], 7))
    expect(result.events.at(-1)).toEqual({ event: { kind: "end", winner: "ana", goal: "sevens" } })
  })
})

describe("the Spicy mode (leaflet pp. 1, 5)", () => {
  it("is won with two connected trios: the leaflet's examples, the 2 and the 5, the 2 and the 9", () => {
    expect(takeIt(onTheVerge([2], 5, true)).events.at(-1)).toEqual({ event: { kind: "end", winner: "ana", goal: "connected" } })
    expect(takeIt(onTheVerge([9], 2, true)).events.at(-1)).toEqual({ event: { kind: "end", winner: "ana", goal: "connected" } })
  })

  it("is won by each of the eight connected pairs the cards print, whichever trio came first", () => {
    for (const [a, b] of CONNECTED) {
      expect(GAME.isOver(takeIt(onTheVerge([a], b, true)).state), `${a} then ${b}`).toBe(true)
      expect(GAME.isOver(takeIt(onTheVerge([b], a, true)).state), `${b} then ${a}`).toBe(true)
    }
  })

  it("is not won by trios that are not connected, however many: three, then a fourth (p. 5)", () => {
    const three = takeIt(onTheVerge([1, 2], 3, true))
    expect(GAME.isOver(three.state)).toBe(false)
    expect(trioNumbersOf(three.state, "ana")).toEqual([1, 2, 3])
    const four = takeIt(onTheVerge([1, 2, 3], 11, true))
    expect(GAME.isOver(four.state)).toBe(false)
  })

  it("is won with the 7 trio too, connected to nothing", () => {
    expect(takeIt(onTheVerge([4], 7, true)).events.at(-1)).toEqual({ event: { kind: "end", winner: "ana", goal: "sevens" } })
  })
})

describe("the end of the game (leaflet p. 5; open point 5)", () => {
  it("names the winner at rank 1 and ranks the others by the trios they won, each with their trios", () => {
    const state = layout({ turn: "ana", won: { ana: [4, 11], bob: [6, 9], cleo: [] }, hands: { ana: [], bob: [1], cleo: [2] }, middle: [5, 5, 5] })
    const over = takeIt(state).state
    const final = results(over)!
    expect(final.winners).toEqual(["ana"])
    expect(final.goal).toBe("trios")
    expect(final.players).toEqual([
      { playerId: "ana", total: 3, rank: 1, detail: [4, 11, 5].map((number) => ({ key: "trio", values: { number }, points: 1 })) },
      { playerId: "bob", total: 2, rank: 2, detail: [6, 9].map((number) => ({ key: "trio", values: { number }, points: 1 })) },
      { playerId: "cleo", total: 0, rank: 3, detail: [] },
    ])
  })

  it("puts the best of the others second whatever their seat, and gives one place to equal counts", () => {
    const ranked = (won: { bob: CardNumber[]; cleo: CardNumber[] }) => {
      const state = layout({ turn: "ana", won: { ana: [4, 11], ...won }, hands: { ana: [], bob: [1], cleo: [2] }, middle: [5, 5, 5] })
      return results(takeIt(state).state)!.players.map(({ playerId, rank }) => [playerId, rank])
    }
    expect(ranked({ bob: [], cleo: [6] })).toEqual([["ana", 1], ["cleo", 2], ["bob", 3]])
    expect(ranked({ bob: [9], cleo: [6] })).toEqual([["ana", 1], ["bob", 2], ["cleo", 2]])
  })

  it("puts the winner by the 7 trio first, ahead of a player who won more trios", () => {
    const state = layout({ turn: "ana", won: { ana: [], bob: [6], cleo: [4, 9] }, hands: { ana: [], bob: [1], cleo: [2] }, middle: [7, 7, 7] })
    expect(results(takeIt(state).state)!.players.map(({ playerId, total, rank }) => [playerId, total, rank])).toEqual([["ana", 1, 1], ["cleo", 2, 2], ["bob", 1, 3]])
  })

  it("gives no results while the game goes on", () => {
    expect(results(onTheVerge([4], 9))).toBeNull()
  })

  it("plays nothing more once the game is over", () => {
    const over = takeIt(onTheVerge([], 7)).state
    expect(refusal(() => fromHand(over, "bob", "bob", "lowest"))).toBe("GAME_OVER")
    expect(GAME.view(over, "bob").turn).toBeNull()
  })

  it("does not come with a trio held in a hand: the three 7s win only once revealed on a turn, one at a time from an end (FAQ 2, 3, 6)", () => {
    const holding = layout({ turn: "ana", hands: { ana: [7, 7, 7], bob: [3], cleo: [3] }, middle: [3] })
    expect(GAME.isOver(holding)).toBe(false)
    const once = fromHand(holding, "ana", "ana", "lowest")
    const twice = fromHand(once, "ana", "ana", "highest")
    expect(GAME.isOver(twice)).toBe(false)
    const thrice = fromHand(twice, "ana", "ana", "lowest")
    expect(GAME.isOver(thrice)).toBe(true)
    expect(results(thrice)!.goal).toBe("sevens")
  })

  it("counts a trio whose cards came from anywhere, none of them from the winner's own hand (p. 5; FAQ 7)", () => {
    const state = layout({ turn: "ana", won: { ana: [1, 2] }, hands: { ana: [12], bob: [6, 9], cleo: [3, 6] }, middle: [6, 10] })
    const over = fromPlace(fromHand(fromHand(state, "ana", "bob", "lowest"), "ana", "cleo", "highest"), "ana", 0)
    expect(trioNumbersOf(over, "ana")).toEqual([1, 2, 6])
    expect(results(over)!.winners).toEqual(["ana"])
  })
})
