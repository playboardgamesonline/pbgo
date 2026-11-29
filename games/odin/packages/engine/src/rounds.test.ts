import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { GAME } from "./game"
import { colorsOut } from "./machine"
import { results } from "./results"
import { deal, handOf, kinds, layout, newState, passTurn, playCards, playRandomly, playStep, problems, refusal, seedOf, shorts, waiting } from "./test-utils"

// Rounds, deals and the end (rulebook, p. 1): a round ends when all players but one pass in a row, and the player who placed the last set starts the next one; a deal
// ends the moment a player has no card left, every card left in a hand is a point, and the player on the left of the last starter deals the next deal; the game ends
// after the deal that leaves a player at 15 points or more, and the fewest points win.

describe("the end of a round (p. 1)", () => {
  it("comes when all the players but one have passed in a row: the set in the middle is discarded, nobody takes from it, and its player starts the next round", () => {
    let state = layout({ players: 4, hands: { ana: "k1 k5", bob: "b1 b2", cleo: "g1 g2", dan: "o1 o2" } })
    state = playCards(state, "ana", "k5")
    state = passTurn(state, "bob")
    state = passTurn(state, "cleo")
    const cleared = step(state, { type: "pass", playerId: "dan" })
    expect(kinds(cleared)).toEqual(["pass", "cleared"])
    expect(cleared.events[1]!.event).toEqual({ kind: "cleared", next: "ana" })
    expect(cleared.state.middle).toEqual([])
    expect(shorts(cleared.state, cleared.state.discard)).toBe("k5")
    expect(cleared.state.seats.map((id) => handOf(cleared.state, id))).toEqual(["k1", "b1 b2", "g1 g2", "o1 o2"])
    expect(waiting(cleared.state)).toEqual(["ana"])
    expect(GAME.view(cleared.state, null).phase).toEqual({ kind: "lead", player: "ana" })
  })

  it("counts only the passes since the last set was placed: a play in between starts the count again", () => {
    let state = layout({ players: 4, hands: { ana: "k1 k5", bob: "b1 b9", cleo: "g1 g2", dan: "o1 o2" } })
    state = playCards(state, "ana", "k1")
    state = passTurn(state, "bob")
    state = passTurn(state, "cleo")
    // Dan plays: the two passes before count for nothing
    state = playCards(state, "dan", "o2")
    state = passTurn(state, "ana")
    state = passTurn(state, "bob")
    expect(state.middle).not.toEqual([])
    const cleared = step(state, { type: "pass", playerId: "cleo" })
    expect(kinds(cleared)).toEqual(["pass", "cleared"])
    expect(waiting(cleared.state)).toEqual(["dan"])
  })

  it("comes with one pass at two players", () => {
    let state = layout({ players: 2, hands: { ana: "k1 k5", bob: "b1 b2" } })
    state = playCards(state, "ana", "k5")
    const cleared = step(state, { type: "pass", playerId: "bob" })
    expect(kinds(cleared)).toEqual(["pass", "cleared"])
    expect(waiting(cleared.state)).toEqual(["ana"])
  })

  it("never comes back to the player who placed the set: they start the next round, and lead again", () => {
    let state = layout({ players: 3, hands: { ana: "k1 k5 k7", bob: "b1", cleo: "g1" } })
    state = playCards(state, "ana", "k7")
    state = passTurn(state, "bob")
    state = passTurn(state, "cleo")
    expect(refusal(() => passTurn(state, "ana"))).toBe("CANNOT_PASS")
    expect(shorts(playCards(state, "ana", "k1"), playCards(state, "ana", "k1").middle)).toBe("k1")
  })
})

describe("the end of a deal (p. 1)", () => {
  it("comes at once when a play empties a hand, and every player scores a point for each card left in their hand", () => {
    const state = layout({ players: 4, hands: { ana: "k1 k2 k3", bob: "b9", cleo: "g1 g2 g3 g4 g5", dan: "o1" }, middle: "r4", turn: "bob", starter: "dan" })
    const ended = playStep(state, "bob", "b9")
    expect(kinds(ended)).toEqual(["play", "end"])
    expect(ended.events[1]!.event).toEqual({ kind: "end", by: "bob", scores: [3, 0, 5, 1] })
    expect(ended.state.scores).toEqual([[3, 0, 5, 1]])
    expect(GAME.view(ended.state, null).phase).toEqual({ kind: "between", ended: "bob", next: "ana" })
  })

  it("leaves the table as it was: the cards in the hands are counted, not shown, and the set that ended it lies in the middle", () => {
    const state = layout({ hands: { ana: "k1 k2", bob: "b9", cleo: "g1" }, middle: "r4", turn: "bob", starter: "ana" })
    const ended = playCards(state, "bob", "b9")
    expect(GAME.view(ended, "cleo").players.map((player) => player.cards)).toEqual([2, 0, 1])
    expect(GAME.view(ended, null).middle?.cards.map((face) => face.type)).toEqual(["card-blue-9"])
  })

  it("is dealt again by the player on the left of the one who started it, and nobody else (p. 1)", () => {
    const state = layout({ hands: { ana: "k1 k2", bob: "b9", cleo: "g1" }, middle: "r4", turn: "bob", starter: "cleo" })
    const ended = playCards(state, "bob", "b9")
    // Cleo started this deal: Ana, on her left, deals the next and starts it
    expect(waiting(ended)).toEqual(["ana"])
    expect(refusal(() => deal(ended, "bob"))).toBe("NOT_YOUR_TURN")
    const next = step(ended, { type: "deal", playerId: "ana" })
    expect(kinds(next)).toEqual(["deal"])
    expect(next.events[0]!.event).toEqual({ kind: "deal", number: 2, starter: "ana", aside: 27 })
    expect(next.state.starter).toBe(0)
    expect(waiting(next.state)).toEqual(["ana"])
    expect(GAME.view(next.state, null).phase).toEqual({ kind: "lead", player: "ana" })
  })

  it("gathers every card in play for the next deal, the cards set aside, the discard and the middle included, and deals nine to each player", () => {
    const state = layout({ players: 5, hands: { ana: "k1 k2", bob: "b9", cleo: "g1", dan: "o1 o2 o3", eva: "p1" }, middle: "r4", discard: "r5 r6 r7", turn: "bob", starter: "ana" })
    const next = deal(playCards(state, "bob", "b9"), "bob")
    expect(next.hands.map((hand) => hand.length)).toEqual([9, 9, 9, 9, 9])
    expect(next.aside).toHaveLength(9)
    expect(next.middle).toEqual([])
    expect(next.discard).toEqual([])
    expect(next.passes).toBe(0)
    expect(problems(next)).toEqual([])
  })

  it("keeps the same two colours out of the game for every deal at two players", () => {
    const start = newState(2, seedOf(11))
    const out = colorsOut(start)
    const states = playRandomly(start, 11)
    expect(states.at(-1)!.scores.length).toBeGreaterThan(1)
    for (const state of states) expect(colorsOut(state)).toEqual(out)
  })

  it("is played by every player in turn as a starter: each deal starts on the left of the one before", () => {
    // the starter changes only when a deal is dealt: the values it takes one after the other are the starters of the deals
    const starters = playRandomly(newState(4, seedOf(3)), 3)
      .map((state) => state.starter)
      .filter((seat, i, all) => i === 0 || seat !== all[i - 1])
    expect(starters.length).toBeGreaterThan(2)
    for (let i = 1; i < starters.length; i++) expect(starters[i]).toBe((starters[i - 1]! + 1) % 4)
  })
})

describe("the end of the game (p. 1)", () => {
  it("comes after the deal that leaves a player at 15 points or more, and no deal follows", () => {
    const state = layout({ hands: { ana: "k1", bob: "b9 b1", cleo: "g1 g2 g3" }, middle: "r4", turn: "bob", starter: "ana", scores: [[0, 6, 12]] })
    const ended = playStep(state, "bob", "b9", "r4")
    // Bob kept a card: he takes the 4 back, the deal goes on
    expect(kinds(ended)).toEqual(["play"])
    const last = playStep(layout({ hands: { ana: "k1 k2", bob: "b9", cleo: "g1 g2 g3" }, middle: "r4", turn: "bob", starter: "ana", scores: [[0, 6, 12]] }), "bob", "b9")
    expect(kinds(last)).toEqual(["play", "end", "over"])
    // Ana has the fewest points, 2, and wins; Cleo reached 15
    expect(last.events[2]!.event).toEqual({ kind: "over", winners: ["ana"] })
    expect(GAME.isOver(last.state)).toBe(true)
    expect(waiting(last.state)).toEqual([])
    expect(refusal(() => deal(last.state, "cleo"))).toBe("GAME_OVER")
  })

  it("goes on while every total is under 15, whatever the points", () => {
    const state = layout({ hands: { ana: "k1 k2", bob: "b9", cleo: "g1 g2" }, middle: "r4", turn: "bob", starter: "ana", scores: [[0, 6, 12]] })
    const ended = playCards(state, "bob", "b9")
    expect(GAME.isOver(ended)).toBe(false)
    expect(ended.scores).toEqual([
      [0, 6, 12],
      [2, 0, 2],
    ])
  })

  it("gives the win to the fewest points", () => {
    const over = layout({ hands: { ana: "", bob: "b1", cleo: "g1" }, turn: "bob", starter: "ana", scores: [[0, 9, 9], [4, 0, 7]] })
    expect(results(over)!.winners).toEqual(["ana"])
    expect(results(over)!.players.map((player) => [player.playerId, player.total, player.rank])).toEqual([
      ["ana", 4, 1],
      ["bob", 9, 2],
      ["cleo", 16, 3],
    ])
  })

  it("shares the win among the players tied for the fewest points, and a place among players with the same points (1, 2, 2, 4)", () => {
    const over = layout({ players: 4, hands: { ana: "", bob: "b1", cleo: "g1", dan: "o1" }, turn: "bob", starter: "ana", scores: [[0, 5, 9, 9], [5, 0, 7, 9]] })
    const result = results(over)!
    expect(result.winners).toEqual(["ana", "bob"])
    expect(result.players.map((player) => [player.playerId, player.total, player.rank])).toEqual([
      ["ana", 5, 1],
      ["bob", 5, 1],
      ["cleo", 16, 3],
      ["dan", 18, 4],
    ])
  })

  it("says for each player the deals played and the deals they ended by playing their last card", () => {
    const over = layout({ hands: { ana: "", bob: "b1", cleo: "g1" }, turn: "bob", starter: "ana", scores: [[0, 9, 9], [3, 0, 4], [0, 2, 3]] })
    const rows = results(over)!.players.map((player) => [player.playerId, player.detail])
    expect(rows).toEqual([
      [
        "ana",
        [
          { key: "hands", points: 3 },
          { key: "ended", points: 2 },
        ],
      ],
      [
        "bob",
        [
          { key: "hands", points: 3 },
          { key: "ended", points: 1 },
        ],
      ],
      [
        "cleo",
        [
          { key: "hands", points: 3 },
          { key: "ended", points: 0 },
        ],
      ],
    ])
  })

  it("has no result while it goes on", () => {
    expect(results(layout({ scores: [[0, 9, 9]] }))).toBeNull()
    expect(GAME.view(newState(3, seedOf(1)), null).results).toBeNull()
  })

  it("always comes: whole games at every table size end, every deal giving a point to every player but one", () => {
    for (let n = 2; n <= 6; n++) {
      const states = playRandomly(newState(n, seedOf(n + 40)), n + 40)
      const last = states.at(-1)!
      expect(GAME.isOver(last), `${n} players`).toBe(true)
      for (const deal of last.scores) expect(deal.filter((points) => points > 0)).toHaveLength(n - 1)
    }
  })
})
