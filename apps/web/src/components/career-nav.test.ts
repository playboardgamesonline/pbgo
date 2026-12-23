import { describe, expect, it } from "vitest"
import { byTime, logoSize } from "./career-nav"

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

describe("logoSize", () => {
  it("gives a square logo and a wide one the same area", () => {
    const wide = logoSize(2.8)
    const near = logoSize(1.4)
    expect(wide.width * wide.height).toBeCloseTo(near.width * near.height)
  })

  it("never passes the height or the width of a row, and keeps the shape", () => {
    for (const ratio of [0.5, 1, 3, 9, null]) {
      const { width, height } = logoSize(ratio)
      expect(height).toBeLessThanOrEqual(2.25)
      expect(width).toBeLessThanOrEqual(5.5)
      expect(width / height).toBeCloseTo(ratio ?? 3)
    }
  })
})
