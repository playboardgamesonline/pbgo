import { describe, expect, it } from "vitest"
import { issuesOf, leftOverall, leftTone, markTone } from "./game-health"

describe("the colour of a figure", () => {
  it("says a share of tables left early", () => {
    expect([null, 0, 20, 21, 35, 36].map(leftTone)).toEqual([null, "good", "good", "watch", "watch", "bad"])
  })
  it("says a mark", () => {
    expect([null, 5, 4, 3.9, 3, 2.9].map(markTone)).toEqual([null, "good", "good", "watch", "watch", "bad"])
  })
})

it("adds the tables of the games up, not their shares", () => {
  expect(leftOverall([{ endedTables: 90, leftTables: 9 }, { endedTables: 10, leftTables: 9 }])).toEqual({ left: 18, ended: 100, share: 18 })
  expect(leftOverall([]).share).toBeNull()
})

it("lists what is wrong, the worst first, and leaves out what rests on too little", () => {
  const games = [
    { game: "fine", left: 10, endedTables: 40 },
    { game: "watch", left: 30, endedTables: 40 },
    { game: "worst", left: 60, endedTables: 12 },
    { game: "few", left: 100, endedTables: 2 },
  ]
  const scores = new Map([
    ["fine", { mean: 2, answers: 6 }],
    ["few", { mean: 1, answers: 1 }],
    ["worst", { mean: 4.5, answers: 9 }],
  ])
  expect(issuesOf(games, scores).map((i) => [i.game, i.kind, i.tone])).toEqual([
    ["worst", "left", "bad"],
    ["fine", "mark", "bad"],
    ["watch", "left", "watch"],
  ])
})
