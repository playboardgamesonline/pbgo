import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { results } from "./results"
import type { Color, Face } from "./catalogue"
import { discardCard, discardStep, handOf, heightsOf, kinds, layout, playCard, playStep, refusal, turnOf, waiting } from "./test-utils"

describe("the third red token (2019 rulebook, p. 6)", () => {
  it("ends the game at once: it is lost, with a score of 0, no rating and nobody among the winners (the readings validated for p. 6)", () => {
    const s = layout({ players: 3, turn: "bob", mistakes: 2, fireworks: { white: 3, red: 2 }, hands: { bob: ["blue-4", "white-1", "white-1", "red-1", "red-1"] } })
    const { state, events } = playStep(s, "bob", "blue-4")
    expect(GAME.isOver(state)).toBe(true)
    expect(waiting(state)).toEqual([])
    // no card is drawn once the game is over
    expect(kinds({ events })).toEqual(["mistake", "end"])
    expect(handOf(state, "bob")).toHaveLength(4)
    expect(events.at(-1)!.event).toEqual({ kind: "end", ending: "mistakes", score: 0, rating: null })
    expect(results(state)).toEqual({
      players: ["ana", "bob", "cleo"].map((playerId) => ({ playerId, total: 0, rank: 1, detail: [] })),
      winners: [],
      coop: "lost",
      score: 0,
      rating: null,
      ending: "mistakes",
    })
  })

  it("ends the game whatever is left in the draw pile, and in the last round too", () => {
    const s = layout({ players: 2, turn: "ana", mistakes: 2, rest: "away", turnsLeft: 2, hands: { ana: ["green-2", "white-1", "white-1", "red-1", "red-1"] } })
    const after = playCard(s, "ana", "green-2")
    expect(results(after)?.coop).toBe("lost")
  })
})

describe("the five fireworks complete (p. 6)", () => {
  it("end the game at once, a resounding victory at 25 points, rated Legendary", () => {
    const s = layout({ players: 2, turn: "ana", fireworks: { white: 5, red: 5, blue: 5, yellow: 5, green: 4 }, hands: { ana: ["green-5", "white-1", "white-1", "red-1", "red-1"] } })
    const { state, events } = playStep(s, "ana", "green-5")
    expect(GAME.isOver(state)).toBe(true)
    expect(kinds({ events })).toEqual(["play", "complete", "end"])
    expect(events.at(-1)!.event).toEqual({ kind: "end", ending: "fireworks", score: 25, rating: "legendary" })
    const ended = results(state)!
    expect(ended.coop).toBe("won")
    expect(ended.winners).toEqual(["ana", "bob"])
    expect(ended.players.map((row) => [row.playerId, row.total, row.rank])).toEqual([
      ["ana", 25, 1],
      ["bob", 25, 1],
    ])
  })

  it("end it at once in the last round too (the reading validated for p. 6)", () => {
    const s = layout({ players: 3, turn: "bob", rest: "away", turnsLeft: 3, fireworks: { white: 5, red: 5, blue: 5, yellow: 5, green: 4 }, hands: { bob: ["green-5", "white-1", "white-1", "red-1", "red-1"] } })
    const after = playCard(s, "bob", "green-5")
    expect(GAME.isOver(after)).toBe(true)
    expect(results(after)?.ending).toBe("fireworks")
    expect(results(after)?.score).toBe(25)
  })
})

describe("the last round (p. 6)", () => {
  it("begins when a player draws the last card: every player plays once more, the next player first and the drawer last, with no draw", () => {
    let s = layout({
      players: 3,
      turn: "ana",
      clues: 4,
      rest: "away",
      deck: ["red-5"],
      hands: { ana: ["white-1", "white-2", "white-3", "white-4", "white-5"], bob: ["red-1", "red-2", "red-3", "red-4", "blue-1"], cleo: ["blue-2", "blue-3", "blue-4", "blue-5", "green-1"] },
    })
    const drew = discardStep(s, "ana", "white-5")
    expect(kinds(drew)).toEqual(["discard", "draw", "lastRound"])
    expect(drew.events.at(-1)!.event).toEqual({ kind: "lastRound", by: "ana" })
    s = drew.state
    expect(s.deck).toEqual([])
    expect(s.turnsLeft).toBe(3)
    expect(turnOf(s)).toBe("bob")

    s = playCard(s, "bob", "red-1")
    expect([turnOf(s), s.turnsLeft, handOf(s, "bob").length]).toEqual(["cleo", 2, 4])
    s = discardCard(s, "cleo", "blue-5")
    expect([turnOf(s), s.turnsLeft, handOf(s, "cleo").length]).toEqual(["ana", 1, 4])
    expect(GAME.isOver(s)).toBe(false)
    const last = playStep(s, "ana", "white-1")
    expect(kinds(last)).toEqual(["play", "end"])
    expect(GAME.isOver(last.state)).toBe(true)
    expect(last.state.turnsLeft).toBe(0)
    expect(last.events.at(-1)!.event).toEqual({ kind: "end", ending: "lastRound", score: 2, rating: "risible" })
    expect(refusal(() => playCard(last.state, "bob", "red-2"))).toBe("GAME_OVER")
  })

  it("still lets a discard bring a blue token back", () => {
    const s = layout({ players: 2, turn: "ana", clues: 6, rest: "away", turnsLeft: 2, hands: { ana: ["white-1", "white-2", "white-3", "white-4", "white-5"] } })
    expect(discardCard(s, "ana", "white-2").clues).toBe(7)
  })
})

describe("the score (pp. 5–7)", () => {
  it("is the sum of the highest card of each firework, a colour with none adding nothing: the booklet's 4 + 2 + 3 + 1 + 4 is 14, Honorable", () => {
    const s = layout({ players: 2, turn: "ana", rest: "away", turnsLeft: 1, fireworks: { white: 4, red: 2, blue: 3, yellow: 1, green: 3 }, hands: { ana: ["green-4", "white-1", "white-1", "red-1", "red-1"] } })
    const after = playCard(s, "ana", "green-4")
    expect(heightsOf(after)).toEqual({ white: 4, red: 2, blue: 3, yellow: 1, green: 4 })
    const ended = results(after)!
    expect(ended.ending).toBe("lastRound")
    expect(ended.score).toBe(14)
    expect(ended.rating).toBe("honorable")
    expect(ended.coop).toBe("won")
    // a line for each firework, in the order of the colours: their words are `score.<colour>` in the game's Sanity
    expect(ended.players[0]!.detail).toEqual([
      { key: "white", points: 4 },
      { key: "red", points: 2 },
      { key: "blue", points: 3 },
      { key: "yellow", points: 1 },
      { key: "green", points: 4 },
    ])
  })

  it("is the same for every player: one score, one end, the whole table winning together after the last round (the reading validated for p. 6)", () => {
    const s = layout({ players: 4, turn: "dan", rest: "away", turnsLeft: 1, hands: { dan: ["white-2", "red-1", "red-1", "red-1"] } })
    const after = discardCard({ ...s, clues: 3 }, "dan", "white-2")
    const ended = results(after)!
    expect(ended.score).toBe(0)
    expect(ended.rating).toBe("risible")
    expect(ended.coop).toBe("won")
    expect(ended.winners).toEqual(["ana", "bob", "cleo", "dan"])
    expect(new Set(ended.players.map((row) => row.total))).toEqual(new Set([0]))
  })

  it("is not given before the game is over", () => {
    const s = layout({ players: 2, turn: "ana", fireworks: { white: 3 } })
    expect(results(s)).toBeNull()
  })

  it("rates each finished score on the scale of the booklet", () => {
    const rate = (fireworks: Partial<Record<Color, number>>, card: Face) => {
      const s = layout({ players: 2, turn: "ana", rest: "away", turnsLeft: 1, clues: 4, fireworks, hands: { ana: [card, "white-1", "white-1", "red-1", "red-1"] } })
      return results(discardCard(s, "ana", card))!.rating
    }
    expect(rate({ white: 5 }, "green-5")).toBe("risible")
    expect(rate({ white: 5, red: 1 }, "green-5")).toBe("mediocre")
    expect(rate({ white: 5, red: 5, blue: 5, yellow: 5, green: 4 }, "green-5")).toBe("extraordinary")
  })
})
