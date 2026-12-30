import { describe, expect, it } from "vitest"
import { playCounts } from "./play-counts"

const member = (userId: string) => ({ userId, name: "Alex" })
const guest = (name: string | null) => ({ userId: null, name })

describe("playCounts", () => {
  it("counts the games, and each person once: a member by their account, a guest by their nickname", () => {
    const played = [
      { game: "trio", seats: [member("a"), guest("Marly")] },
      { game: "trio", seats: [member("a"), member("b"), guest(" marly ")] },
      { game: "odin", seats: [member("a"), guest(null)] },
    ]
    expect(playCounts(played, new Set())).toEqual({ trio: { games: 2, players: 3 }, odin: { games: 1, players: 1 } })
  })

  it("leaves out the tables the owner tried alone, not the ones they played with others", () => {
    const played = [
      { game: "trio", seats: [member("owner"), guest("tab")] },
      { game: "trio", seats: [member("owner"), member("b")] },
    ]
    expect(playCounts(played, new Set(["owner"]))).toEqual({ trio: { games: 1, players: 2 } })
  })
})
