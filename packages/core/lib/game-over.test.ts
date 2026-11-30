import type { PlayerResult, Results } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import type { CoreView } from "./binding"
import { activityOf, barsOf, endingOf, labelledPlacesOf, ordinal, placesOf, pointsLine, rankedResults, rewardsMotion, scoredOf, scoreText, sectionMotion, signed, summaryOf, twoSided, winnerAnnouncement } from "./game-over"
import type { PublicGame } from "./game-types"
import { REDUCED_FADE } from "./motion-preference"
import { DEFAULT_SKIN } from "./skin"

const result = (playerId: string, total: number, rank: number): PlayerResult => ({ playerId, total, rank, detail: [] })

describe("endingOf", () => {
  it("is a victory when somebody won", () => {
    expect(endingOf({ winners: ["b"], players: [result("a", 4, 2), result("b", 9, 1)] })).toBe("victory")
  })

  it("is a victory for a tie and for a table that won together", () => {
    expect(endingOf({ winners: ["a", "b"], players: [result("a", 7, 1), result("b", 7, 1)] })).toBe("victory")
    expect(endingOf({ winners: ["a", "b"], players: [result("a", 12, 1), result("b", 12, 1)], coop: "won" })).toBe("victory")
  })

  it("is a defeat for a table that lost together, which has nobody to crown", () => {
    expect(endingOf({ winners: [], players: [result("a", 7, 1), result("b", 7, 1)], coop: "lost" })).toBe("defeat")
  })

  it("is not a defeat when nobody is named without the table having lost together", () => {
    expect(endingOf({ winners: [], players: [result("a", 7, 1), result("b", 3, 2)] })).toBe("victory")
  })
})

describe("winnerAnnouncement", () => {
  const game = { code: "ABCD", players: [{ id: "a", nickname: "Ada" }, { id: "b", nickname: "Bob" }] } as PublicGame
  const phrases = ["Bravo {pseudo}"]
  const pts = (points: number) => `${points} pts`
  const viewOf = (results: Results): CoreView => ({ results })

  it("announces the winner with a phrase of the skin, then the names and the points", () => {
    const view = viewOf({ winners: ["b"], players: [result("a", 4, 2), result("b", 9, 1)] })
    expect(winnerAnnouncement(game, view, phrases, pts)).toEqual({ kind: "victory", phrase: "Bravo", detail: "Bob · 9 pts", winners: ["b"] })
  })

  it("varies the phrase from one game of a table to the next: with the length of the view's own log, or the version of the last move in the log of the table", () => {
    const view = viewOf({ winners: ["b"], players: [result("a", 4, 2), result("b", 9, 1)] })
    const many = ["A {pseudo}", "B {pseudo}", "C {pseudo}", "D {pseudo}", "E {pseudo}", "F {pseudo}", "G {pseudo}", "H {pseudo}"]
    const seen = new Set<string>()
    for (let v = 1; v <= 40; v++) seen.add(winnerAnnouncement({ ...game, log: [{ v, event: {} }] }, view, many, pts).phrase)
    expect(seen.size).toBeGreaterThan(3)
    const same = (v: number) => winnerAnnouncement({ ...game, log: [{ v: 5, event: {} }, { v, event: {} }] }, view, many, pts).phrase
    expect(same(9)).toBe(same(9))
  })

  it("announces every winner of a tie, and a table that won together as a victory of the whole table", () => {
    const together = viewOf({ winners: ["a", "b"], players: [result("a", 12, 1), result("b", 12, 1)], coop: "won" })
    expect(winnerAnnouncement(game, together, phrases, pts)).toEqual({ kind: "victory", phrase: "Bravo", detail: "Ada & Bob · 12 pts", winners: ["a", "b"] })
  })

  it("announces a table that lost together as a defeat in the words it is given, with nobody to show and no phrase of victory", () => {
    const view = viewOf({ winners: [], players: [result("a", 7, 1), result("b", 7, 1)], coop: "lost" })
    expect(winnerAnnouncement(game, view, phrases, pts, "Defeat")).toEqual({ kind: "defeat", phrase: "Defeat", detail: "7 pts", winners: [] })
    expect(winnerAnnouncement(game, view, phrases, pts, "Défaite").phrase).toBe("Défaite")
  })

  it("words a defeat with the platform's own label when the board gives none", () => {
    const view = viewOf({ winners: [], players: [result("a", 7, 1)], coop: "lost" })
    expect(winnerAnnouncement(game, view).phrase).toBe(DEFAULT_SKIN.texts.defeatTitle)
    expect(winnerAnnouncement(game, view).detail).toBe("7 pts")
  })

  it("writes no points for a game that counts none: the names of the winners alone, and nothing under a defeat", () => {
    const teams = viewOf({ winners: ["a", "b"], players: [result("a", 0, 1), result("b", 0, 1), result("c", 0, 3)] })
    const three = { ...game, players: [...game.players, { id: "c", nickname: "Cleo" }] } as PublicGame
    expect(winnerAnnouncement(three, teams, phrases, pts)).toEqual({ kind: "victory", phrase: "Bravo", detail: "Ada & Bob", winners: ["a", "b"] })
    const lost = viewOf({ winners: [], players: [result("a", 0, 1), result("b", 0, 1)], coop: "lost" })
    expect(winnerAnnouncement(game, lost, phrases, pts, "Defeat")).toEqual({ kind: "defeat", phrase: "Defeat", detail: "", winners: [] })
  })

  it("announces nothing before the game has results", () => {
    expect(winnerAnnouncement(game, { results: null })).toEqual({ kind: "victory", phrase: "", detail: "", winners: [] })
    expect(winnerAnnouncement(game, {})).toEqual({ kind: "victory", phrase: "", detail: "", winners: [] })
  })
})

describe("rankedResults", () => {
  it("puts the players from the first place to the last", () => {
    const results: Results = { winners: ["b"], players: [result("a", 4, 3), result("b", 9, 1), result("c", 6, 2)] }
    expect(rankedResults(results).map((r) => r.playerId)).toEqual(["b", "c", "a"])
  })

  it("keeps the seat order between players of the same place", () => {
    const results: Results = { winners: ["a", "c"], players: [result("a", 7, 1), result("b", 2, 3), result("c", 7, 1), result("d", 2, 3)] }
    expect(rankedResults(results).map((r) => r.playerId)).toEqual(["a", "c", "b", "d"])
  })

  it("leaves the results untouched", () => {
    const players = [result("a", 4, 2), result("b", 9, 1)]
    rankedResults({ winners: ["b"], players })
    expect(players.map((r) => r.playerId)).toEqual(["a", "b"])
  })
})

describe("placesOf", () => {
  const ids = (results: Results) => placesOf(results).map((place) => ({ rank: place.rank, players: place.results.map((r) => r.playerId) }))

  it("makes a place of each player at a table where everybody has a rank of their own", () => {
    const results: Results = { winners: ["b"], players: [result("a", 4, 3), result("b", 9, 1), result("c", 6, 2)] }
    expect(ids(results)).toEqual([
      { rank: 1, players: ["b"] },
      { rank: 2, players: ["c"] },
      { rank: 3, players: ["a"] },
    ])
  })

  it("gathers the players of a tie on one place, and the next place keeps its rank", () => {
    const results: Results = { winners: ["a", "c"], players: [result("a", 7, 1), result("b", 2, 3), result("c", 7, 1)] }
    expect(ids(results)).toEqual([
      { rank: 1, players: ["a", "c"] },
      { rank: 3, players: ["b"] },
    ])
  })

  it("gathers the members of a team: they have the rank of their team", () => {
    const results: Results = { winners: ["a", "b"], players: [result("a", 12, 1), result("c", 9, 2), result("b", 12, 1), result("d", 9, 2)] }
    expect(ids(results)).toEqual([
      { rank: 1, players: ["a", "b"] },
      { rank: 2, players: ["c", "d"] },
    ])
  })

  it("makes one place of a table that plays together, whether it won or lost", () => {
    const players = [result("a", 7, 1), result("b", 7, 1), result("c", 7, 1)]
    expect(ids({ winners: ["a", "b", "c"], players, coop: "won" })).toEqual([{ rank: 1, players: ["a", "b", "c"] }])
    expect(ids({ winners: [], players, coop: "lost" })).toEqual([{ rank: 1, players: ["a", "b", "c"] }])
  })

  it("keeps the seat order inside a place, and leaves the results untouched", () => {
    const players = [result("a", 4, 2), result("b", 9, 1), result("c", 4, 2)]
    expect(ids({ winners: ["b"], players })[1]!.players).toEqual(["a", "c"])
    expect(players.map((r) => r.playerId)).toEqual(["a", "b", "c"])
  })
})

describe("scoreText", () => {
  it("writes a score with the unit in the singular for one point", () => {
    expect([0, 1, -1, 2, 9, -3].map(scoreText)).toEqual(["0 pts", "1 pt", "-1 pt", "2 pts", "9 pts", "-3 pts"])
  })
})

describe("ordinal", () => {
  it("writes a place in words", () => {
    expect([1, 2, 3, 4, 10].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "10th"])
  })

  it("says th for the teens and goes on with the units after them", () => {
    expect([11, 12, 13, 21, 22, 23, 101, 111].map(ordinal)).toEqual(["11th", "12th", "13th", "21st", "22nd", "23rd", "101st", "111th"])
  })
})

describe("scoredOf", () => {
  it("counts points when a player has a score or a line of detail", () => {
    expect(scoredOf({ winners: ["a"], players: [result("a", 9, 1), result("b", 4, 2)] })).toBe(true)
    expect(scoredOf({ winners: ["a"], players: [{ ...result("a", 0, 1), detail: [{ key: "cards", points: 0 }] }, result("b", 0, 2)] })).toBe(true)
  })

  it("does not for a game with nothing to add up", () => {
    expect(scoredOf({ winners: ["a"], players: [result("a", 0, 1), result("b", 0, 2)] })).toBe(false)
  })
})

describe("twoSided", () => {
  it("is a game that counts no points and whose losers all share one place, as the members of a team that lost do", () => {
    expect(twoSided({ winners: ["a", "b"], players: [result("a", 0, 1), result("b", 0, 1), result("c", 0, 3), result("d", 0, 3)] })).toBe(true)
    expect(twoSided({ winners: ["a"], players: [result("a", 0, 1), result("b", 0, 2), result("c", 0, 2)] })).toBe(true)
  })

  it("is not a game that counts points, one that ranks its losers, or one with nobody who lost", () => {
    expect(twoSided({ winners: ["a"], players: [result("a", 9, 1), result("b", 4, 2), result("c", 4, 2)] })).toBe(false)
    expect(twoSided({ winners: ["a"], players: [result("a", 0, 1), result("b", 0, 2), result("c", 0, 3)] })).toBe(false)
    expect(twoSided({ winners: ["a", "b"], players: [result("a", 0, 1), result("b", 0, 1)] })).toBe(false)
  })
})

describe("labelledPlacesOf", () => {
  const teams: Results = { winners: ["a", "c"], players: [result("a", 0, 1), result("b", 0, 3), result("c", 0, 1), result("d", 0, 3)] }

  it("names each place as the game says, the team of a game played in teams", () => {
    const team: Record<string, string> = { a: "Sherlock team", c: "Sherlock team", b: "Moriarty team", d: "Moriarty team" }
    const places = labelledPlacesOf(teams, (place) => team[place.results[0]!.playerId])
    expect(places.map((place) => [place.rank, place.label, place.results.map((r) => r.playerId)])).toEqual([
      [1, "Sherlock team", ["a", "c"]],
      [3, "Moriarty team", ["b", "d"]],
    ])
  })

  it("names none when the game names none, and keeps the places as they are", () => {
    expect(labelledPlacesOf(teams)).toEqual(placesOf(teams))
    expect(labelledPlacesOf(teams, () => undefined)).toEqual(placesOf(teams))
  })
})

describe("summaryOf", () => {
  const four: Results = { winners: ["b"], players: [result("a", 4, 3), result("b", 9, 1), result("c", 6, 2), result("d", 1, 4)] }

  it("tells a winner that they won, with their score", () => {
    expect(summaryOf(four, "b")).toEqual({ title: "You won", outcome: "win", place: 1, of: 4, points: 9 })
  })

  it("gives a place to a player who did not win at a table of more than two", () => {
    expect(summaryOf(four, "c")).toMatchObject({ title: "2nd place", outcome: "loss", place: 2 })
    expect(summaryOf(four, "d")).toMatchObject({ title: "4th place", place: 4 })
  })

  it("says lost at a table of two", () => {
    expect(summaryOf({ winners: ["a"], players: [result("a", 5, 1), result("b", 3, 2)] }, "b")).toMatchObject({ title: "You lost", outcome: "loss", place: 2 })
  })

  it("calls it a draw when every player is a winner", () => {
    expect(summaryOf({ winners: ["a", "b"], players: [result("a", 5, 1), result("b", 5, 1)] }, "a")).toMatchObject({ title: "Draw", outcome: "draw", place: 1 })
  })

  it("says that the first of a tie at the top of a larger table won", () => {
    expect(summaryOf({ winners: ["a", "c"], players: [result("a", 7, 1), result("b", 2, 3), result("c", 7, 1)] }, "c")).toMatchObject({ title: "You won", outcome: "win", place: 1 })
  })

  it("tells a table that plays together that it won or lost as one, with no place", () => {
    const won: Results = { winners: ["a", "b"], players: [result("a", 12, 1), result("b", 12, 1)], coop: "won" }
    const lost: Results = { winners: [], players: [result("a", 7, 1), result("b", 7, 1)], coop: "lost" }
    expect(summaryOf(won, "a")).toEqual({ title: "Victory", outcome: "win", place: null, of: 2, points: 12 })
    expect(summaryOf(lost, "b")).toEqual({ title: "Defeat", outcome: "loss", place: null, of: 2, points: 7 })
  })

  it("tells a player who lost with their team, in a game that counts no points, that they lost, and keeps the place of a game that ranks its losers", () => {
    // three winners at five players, the two others share the next rank: a team game won by an event (TimeBomb)
    const teams: Results = { winners: ["a", "c", "e"], players: [result("a", 0, 1), result("c", 0, 1), result("e", 0, 1), result("b", 0, 4), result("d", 0, 4)] }
    expect(summaryOf(teams, "b")).toEqual({ title: "You lost", outcome: "loss", place: 4, of: 5, points: null })
    expect(summaryOf(teams, "c")).toEqual({ title: "You won", outcome: "win", place: 1, of: 5, points: null })
    // no points, but places the game gives the losers (the order they left in): a place is told
    const race: Results = { winners: ["a"], players: [result("a", 0, 1), result("b", 0, 2), result("c", 0, 3)] }
    expect(summaryOf(race, "c")).toMatchObject({ title: "3rd place", place: 3 })
    // points, and the losers tied: a place is told, as before
    const tied: Results = { winners: ["a"], players: [result("a", 9, 1), result("b", 4, 2), result("c", 4, 2)] }
    expect(summaryOf(tied, "b")).toMatchObject({ title: "2nd place", place: 2 })
  })

  it("has no score for a game that does not count points", () => {
    expect(summaryOf({ winners: ["a"], players: [result("a", 0, 1), result("b", 0, 2)] }, "a").points).toBeNull()
  })

  it("only says it is over to a visitor the results do not name", () => {
    expect(summaryOf(four, null)).toMatchObject({ title: "Game over", place: null, points: null })
    expect(summaryOf(four, "zed")).toMatchObject({ title: "Game over" })
  })
})

describe("pointsLine", () => {
  const pts = (points: number) => `${points} pts`

  it("writes a gain with a plus sign", () => {
    expect(pointsLine(10, pts)).toBe("+10 pts")
  })

  it("writes zero and a loss as they are", () => {
    expect(pointsLine(0, pts)).toBe("0 pts")
    expect(pointsLine(-3, pts)).toBe("-3 pts")
  })
})

describe("signed", () => {
  it("is the score chip's number", () => {
    expect(signed(3)).toBe("+3")
    expect(signed(0)).toBe("0")
    expect(signed(-2)).toBe("-2")
  })
})

describe("sectionMotion", () => {
  it("settles the panel with a spring when the game is lively", () => {
    const m = sectionMotion("lively")
    expect(m.transition).toMatchObject({ type: "spring" })
    expect(m.initial).toEqual({ opacity: 0, y: 24, scale: 0.97 })
    expect(m.animate).toEqual({ opacity: 1, y: 0, scale: 1 })
  })

  it("only slides the panel in, with no spring and no scale, when the game is calm", () => {
    const m = sectionMotion("calm")
    expect(m.transition).not.toHaveProperty("type")
    expect(m.initial).toEqual({ opacity: 0, y: 12, scale: 1 })
  })

  it("only fades the panel under reduced motion, for 150 ms at most", () => {
    const m = sectionMotion("reduced")
    expect(m.initial).toEqual({ opacity: 0, y: 0, scale: 1 })
    expect(m.transition).toMatchObject({ duration: REDUCED_FADE })
  })

  it("goes out the way it came in", () => {
    for (const motion of ["reduced", "calm", "lively"] as const) {
      const m = sectionMotion(motion)
      expect(m.exit).toEqual(m.initial)
    }
  })
})

describe("activityOf", () => {
  const turn = (playerId: string, moves: number) => ({ playerId, entries: Array.from({ length: moves }, (_, i) => i) })

  it("counts the turns each player took and the moves they made in them", () => {
    // The history is the board's, the newest turn first: the order does not change the count
    const history = [turn("a", 1), turn("c", 1), turn("b", 2), turn("a", 3)]
    expect(activityOf(history, ["a", "b", "c"])).toEqual([
      { playerId: "a", turns: 2, moves: 4 },
      { playerId: "b", turns: 1, moves: 2 },
      { playerId: "c", turns: 1, moves: 1 },
    ])
  })

  it("keeps the order it is given the players in, and gives one the history never names no turn", () => {
    expect(activityOf([turn("b", 2)], ["c", "b", "a"])).toEqual([
      { playerId: "c", turns: 0, moves: 0 },
      { playerId: "b", turns: 1, moves: 2 },
      { playerId: "a", turns: 0, moves: 0 },
    ])
  })

  it("leaves out a turn that is nobody's of the table", () => {
    expect(activityOf([turn("ghost", 5)], ["a"])).toEqual([{ playerId: "a", turns: 0, moves: 0 }])
  })

  it("is empty for a table with no players", () => {
    expect(activityOf([turn("a", 1)], [])).toEqual([])
  })
})

describe("barsOf", () => {
  it("gives the highest value the whole bar and the others their share of it", () => {
    expect(barsOf([10, 5, 0])).toEqual([100, 50, 0])
  })

  it("starts a chart from the lowest value when one is below zero, with a bar that can still be seen for it", () => {
    expect(barsOf([-3, -14])).toEqual([100, 4])
    expect(barsOf([6, -2, 0])).toEqual([100, 4, 25])
  })

  it("never lets a value that is not zero shrink out of sight", () => {
    expect(barsOf([200, 1])).toEqual([100, 4])
  })

  it("has no bar to compare when everybody has the same value", () => {
    expect(barsOf([0, 0, 0])).toEqual([0, 0, 0])
    expect(barsOf([])).toEqual([])
  })
})

describe("rewardsMotion", () => {
  it("opens the row and fades it in, and closes it the way it opened", () => {
    const m = rewardsMotion("calm")
    expect(m.initial).toEqual({ opacity: 0, height: 0 })
    expect(m.animate).toEqual({ opacity: 1, height: "auto" })
    expect(m.exit).toEqual(m.initial)
  })

  it("is quick under reduced motion", () => {
    expect(rewardsMotion("reduced").transition.duration).toBeLessThanOrEqual(REDUCED_FADE)
  })
})
