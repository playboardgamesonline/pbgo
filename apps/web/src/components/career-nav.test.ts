import { describe, expect, it } from "vitest"
import { byTime } from "./career-nav"

describe("byTime", () => {
  it("puts the game the member spent the most time at first, whatever the number of games", () => {
    const games = [
      { name: "Skyjo", played: 9, seconds: 600 },
      { name: "Hanabi", played: 2, seconds: 4000 },
    ]
    expect(byTime(games).map((game) => game.name)).toEqual(["Hanabi", "Skyjo"])
    expect(games[0]?.name).toBe("Skyjo")
  })

  it("puts a game whose time is not known after the others, the most played first", () => {
    const games = [
      { name: "Odin", played: 1, seconds: 0 },
      { name: "Trio", played: 5 },
      { name: "Skyjo", played: 1, seconds: 60 },
    ]
    expect(byTime(games).map((game) => game.name)).toEqual(["Skyjo", "Trio", "Odin"])
  })
})
