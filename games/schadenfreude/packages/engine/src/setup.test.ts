import { describe, expect, it } from "vitest"
import { CATALOGUE, deckFor } from "./catalogue"
import { GAME } from "./game"

const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` }))

describe("the deal", () => {
  it("has 50 cards in the box: twelve in each suit and two Jesters", () => {
    expect(CATALOGUE).toHaveLength(50)
    expect(new Set(CATALOGUE.map((card) => card.id)).size).toBe(50)
  })
  it.each([
    [3, 38, 12],
    [4, 50, 12],
    [5, 50, 10],
  ])("at %i players uses %i cards and deals %i", (n, deck, hand) => {
    expect(deckFor(n)).toHaveLength(deck)
    const state = GAME.setup({ players: players(n), options: {}, seed: 1 })
    expect(state.hands.map((cards) => cards.length)).toEqual(Array.from({ length: n }, () => hand))
    expect(new Set(state.hands.flat()).size).toBe(n * hand)
  })
  it("leaves the -2, the -1 and the 9 out at three players", () => expect([...new Set(deckFor(3).map((id) => Number(id.split(":")[1])))].sort((a, b) => a - b)).toEqual([-3, 0, 1, 2, 3, 4, 5, 6, 7, 8, 10]))
  it.each([0, 1, 2, 6])("refuses a table of %i", (n) => expect(() => GAME.setup({ players: players(n), options: {}, seed: 1 })).toThrow(expect.objectContaining({ code: "INVALID_PLAYERS" })))
})
