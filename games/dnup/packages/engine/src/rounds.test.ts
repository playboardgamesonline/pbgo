import { cardOf } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { CATALOGUE, STAR, cardsInPlay } from "./catalogue"
import { GAME } from "./game"
import { results } from "./results"
import { deal, handNames, idsIn, kinds, layout, play, problems, refusal, rotate, setNames, viewOf, waiting } from "./test-utils"

describe("a turn (p. 1)", () => {
  it("begins with the set in front of its player going to the discard pile, face down: the engine does it as the turn comes (the reading taken, 7)", () => {
    const state = layout({ players: 3, hands: { ana: ["9/3"], bob: ["2/4", "8/1"], cleo: ["2/4"] }, sets: { bob: ["5/7"] }, turn: { player: "ana" } })
    const result = step(state, { type: "rotate", playerId: "ana" })
    expect(kinds(result)).toEqual(["rotate", "discard"])
    expect(result.events[1]!.event).toMatchObject({ kind: "discard", by: "bob", area: 0, cards: [{ type: "5-7", value: 5 }] })
    expect(setNames(result.state, "bob")).toEqual([])
    expect(result.state.discard[0]).toBe(state.areas[1]![0]![0])
    expect(problems(result.state)).toEqual([])
  })

  it("passes to the player on the left, clockwise (p. 1)", () => {
    const state = layout({ players: 4, hands: { ana: ["9/3"], bob: ["2/4"], cleo: ["2/4"], dan: ["1/6"] }, turn: { player: "cleo" }, rest: "hands" })
    expect(waiting(rotate(state, "cleo"))).toBe("dan")
    expect(waiting(rotate(rotate(state, "cleo"), "dan"))).toBe("ana")
  })

  it("is taken by the player the game waits for, and by nobody else (NOT_YOUR_TURN)", () => {
    const state = layout({ players: 3, hands: { ana: ["9/3"], bob: ["2/4"], cleo: ["2/4"] }, turn: { player: "ana" } })
    expect(refusal(() => rotate(state, "bob"))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => step(state, { type: "rotate", playerId: "stranger" }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => deal(state, "ana"))).toBe("INVALID_PHASE")
  })
})

describe("the players who play their last cards, at three to five players (p. 2)", () => {
  /** Ana holds her last card; Bob and Cleo play on. */
  const lastCard = () => layout({ players: 3, hands: { ana: ["6/2"], bob: ["9/1", "2/4"], cleo: ["3/7", "4/2"] }, won: { ana: 1 }, turn: { player: "ana" } })

  it("give the first 2 letter tokens; they take no more turns, and their set stays in front of them", () => {
    const result = step(lastCard(), { type: "play", playerId: "ana", cards: idsIn(lastCard(), "ana", ["6/2"]) })
    const after = result.state
    expect(kinds(result)).toEqual(["play", "finish"])
    expect(result.events[1]!.event).toEqual({ kind: "finish", by: "ana", place: 1, won: 2 })
    expect(after.won).toEqual([3, 0, 0])
    expect(after.finishers).toEqual([0])
    expect(setNames(after, "ana")).toEqual(["6/2"])
    expect(waiting(after)).toBe("bob")
    expect(viewOf(after, null).players[0]).toMatchObject({ hand: 0, finished: 1, won: 3 })
    expect(problems(after)).toEqual([])
  })

  it("leave that set for one set of turns: it is discarded when their turn would have come, and the next player plays (the reading validated)", () => {
    const after = play(lastCard(), "ana", ["6/2"])
    const bob = rotate(after, "bob")
    expect(setNames(bob, "ana")).toEqual(["6/2"])
    const result = step(bob, { type: "rotate", playerId: "cleo" })
    expect(kinds(result)).toEqual(["rotate", "discard"])
    expect(result.events[1]!.event).toMatchObject({ kind: "discard", by: "ana" })
    expect(setNames(result.state, "ana")).toEqual([])
    expect(waiting(result.state)).toBe("bob")
    expect(problems(result.state)).toEqual([])
  })

  it("lose that set to a higher set of the same size: its cards are simply discarded, not returned (p. 2)", () => {
    const after = play(lastCard(), "ana", ["6/2"])
    const result = step(after, { type: "play", playerId: "bob", cards: idsIn(after, "bob", ["9/1"]) })
    expect(result.events.map(({ event }) => event)).toContainEqual(expect.objectContaining({ kind: "beaten", owner: "ana", to: "discard" }))
    expect(handNames(result.state, "ana")).toEqual([])
    expect(setNames(result.state, "ana")).toEqual([])
    expect(result.state.discard).toContain(after.areas[0]![0]![0])
    expect(problems(result.state)).toEqual([])
  })

  it("give the second 1 letter token, and the round ends at once; its winner deals the next one (the reading taken, 8)", () => {
    // Ana goes out first, Bob beats her set (it is discarded), Cleo rotates, and the turn passes Ana to Bob, who plays his last card
    const before = rotate(play(play(lastCard(), "ana", ["6/2"]), "bob", ["9/1"]), "cleo")
    expect(waiting(before)).toBe("bob")
    expect(problems(before)).toEqual([])
    const result = step(before, { type: "play", playerId: "bob", cards: idsIn(before, "bob", ["2/4"]) })
    expect(kinds(result)).toEqual(["play", "finish", "end"])
    expect(result.events.at(-1)!.event).toEqual({ kind: "end", round: 1, finishers: ["ana", "bob"] })
    expect(result.state.won).toEqual([3, 1, 0])
    expect(waiting(result.state)).toBe("ana")
    expect(viewOf(result.state, "cleo").phase).toEqual({ kind: "between", dealer: "ana", finishers: ["ana", "bob"], clock: false })
    expect(viewOf(result.state, "cleo").me?.moves).toBeNull()
    expect(problems(result.state)).toEqual([])
    // between two rounds only the deal is taken, from the winner of the round
    expect(refusal(() => rotate(result.state, "ana"))).toBe("INVALID_PHASE")
    expect(refusal(() => deal(result.state, "cleo"))).toBe("NOT_YOUR_TURN")
  })

  it("can only be made by A or B: a player whose hand is emptied by nothing else stays in", () => {
    const state = layout({ players: 3, hands: { ana: ["6/2"], bob: ["9/1"], cleo: ["3/7"] }, turn: { player: "ana" } })
    expect(rotate(state, "ana").finishers).toEqual([])
  })
})

describe("a new round (the reading validated: what a new round keeps)", () => {
  const between = (seed?: number) =>
    layout({
      players: 3,
      hands: { cleo: ["3/7", "4/2"] },
      sets: { ana: ["6/2"], bob: ["9/1"] },
      discard: ["1/5", "2/4"],
      finishers: ["ana", "bob"],
      won: { ana: 2, bob: 1 },
      rest: "discard",
      seed,
    })

  it("is dealt by the winner of the last one: every card of the table gathered, shuffled and dealt again, the tokens kept", () => {
    const result = step(between(), { type: "deal", playerId: "ana" })
    const after = result.state
    expect(after.round).toBe(2)
    expect(after.won).toEqual([2, 1, 0])
    expect(after.finishers).toEqual([])
    expect(after.discard).toEqual([])
    expect(after.areas.flat().every((set) => set.length === 0)).toBe(true)
    expect(after.hands.map((hand) => hand.length)).toEqual([10, 10, 10])
    expect([...after.hands.flat().map((id) => cardOf(after.ids, id))].sort((a, b) => a - b)).toEqual(cardsInPlay(3))
    expect(kinds(result)).toEqual(["round"])
    expect(result.events[0]!.event).toEqual({ kind: "round", number: 2, first: after.seats[after.turn.seat] })
    expect(problems(after)).toEqual([])
  })

  it("begins with the player who now holds the star card, whoever dealt", () => {
    const starCard = CATALOGUE.indexOf(STAR)
    const firsts = new Set<number>()
    for (let seed = 1; seed < 30; seed++) {
      const after = deal(between(seed * 977), "ana")
      expect(after.hands[after.turn.seat]!.map((id) => cardOf(after.ids, id))).toContain(starCard)
      firsts.add(after.turn.seat)
    }
    expect(firsts.size).toBe(3)
  })
})

describe("the end of the game (p. 2)", () => {
  it("comes at once with a 4th letter token, in the middle of a round: every other player loses", () => {
    const state = layout({ players: 4, hands: { ana: ["6/2"], bob: ["9/1"], cleo: ["3/7"], dan: ["4/2"] }, won: { ana: 2, bob: 3, cleo: 3 }, turn: { player: "ana" } })
    const result = step(state, { type: "play", playerId: "ana", cards: idsIn(state, "ana", ["6/2"]) })
    expect(kinds(result)).toEqual(["play", "finish", "over"])
    expect(result.events.at(-1)!.event).toEqual({ kind: "over", winners: ["ana"] })
    expect(GAME.isOver(result.state)).toBe(true)
    expect(GAME.waitingFor!(result.state)).toEqual([])
    expect(refusal(() => rotate(result.state, "bob"))).toBe("GAME_OVER")
    expect(problems(result.state)).toEqual([])
  })

  it("comes with the second player out of cards when their token is the 4th", () => {
    const state = layout({ players: 3, hands: { bob: ["9/1"], cleo: ["3/7"] }, finishers: ["ana"], won: { ana: 2, bob: 3 }, turn: { player: "bob" } })
    const result = step(state, { type: "play", playerId: "bob", cards: idsIn(state, "bob", ["9/1"]) })
    expect(kinds(result)).toEqual(["play", "finish", "end", "over"])
    expect(result.state.won).toEqual([2, 4, 0])
    expect(GAME.isOver(result.state)).toBe(true)
  })

  it("ranks the winner first and the others by their letter tokens, players with as many sharing a place (the reading validated)", () => {
    const state = layout({ players: 5, hands: { ana: ["6/2"], bob: ["9/1"], cleo: ["3/7"], dan: ["4/2"], eva: ["2/4"] }, won: { ana: 3, bob: 1, cleo: 3, dan: 0, eva: 1 }, turn: { player: "ana" } })
    const after = play(state, "ana", ["6/2"])
    expect(results(after)).toEqual({
      players: [
        { playerId: "ana", total: 5, rank: 1, detail: [{ key: "tokens", points: 5 }] },
        { playerId: "cleo", total: 3, rank: 2, detail: [{ key: "tokens", points: 3 }] },
        { playerId: "bob", total: 1, rank: 3, detail: [{ key: "tokens", points: 1 }] },
        { playerId: "eva", total: 1, rank: 3, detail: [{ key: "tokens", points: 1 }] },
        { playerId: "dan", total: 0, rank: 5, detail: [{ key: "tokens", points: 0 }] },
      ],
      winners: ["ana"],
    })
    // 5 + 3 + 1 + 1 = 10 tokens out of the 16 of the box; the engine counts with no limit (the spec, Scoring)
  })

  it("gives no results while it goes on", () => {
    expect(results(layout({ players: 3, hands: { ana: ["6/2"], bob: ["9/1"], cleo: ["3/7"] }, won: { ana: 3, bob: 3, cleo: 3 } }))).toBeNull()
  })
})
