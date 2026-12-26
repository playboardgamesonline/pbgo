import { describe, expect, it } from "vitest"
import { act, id, newGame, rigged, until } from "./test-utils"
import { playerView } from "./view"

describe("who sees what", () => {
  const s = rigged(["werewolf", "werewolf", "seer", "hunter", "witch", "cupid", "littleGirl", "thief", "villager", "villager"])

  it("shows a player their own card only", () => {
    const view = playerView(s, id(s, 2))
    expect(view.me?.card.type).toBe("seer")
    expect(view.players.filter((seat) => seat.card !== null).map((seat) => seat.id)).toEqual([id(s, 2)])
  })

  it("shows the Werewolves who the others are, not their cards", () => {
    const view = playerView(s, id(s, 0))
    expect(view.players.filter((seat) => seat.card !== null).map((seat) => seat.id)).toEqual([id(s, 0)])
    expect(view.me?.wolves).toEqual([id(s, 1)])
  })

  it("shows the middle to the Thief alone", () => {
    expect(playerView(s, id(s, 7)).me?.middle).toHaveLength(2)
    expect(playerView(s, id(s, 2)).me?.middle).toEqual([])
  })

  it("shows nothing hidden to anybody outside the table", () => {
    const view = playerView(s, null)
    expect(view.me).toBeNull()
    expect(view.players.every((seat) => seat.card === null)).toBe(true)
  })

  it("shows every card to the dead", () => {
    const dead = { ...s, alive: s.alive.map((_, seat) => seat !== 5) }
    expect(playerView(dead, id(s, 5)).players.every((seat) => seat.card !== null)).toBe(true)
    expect(playerView(dead, id(s, 5)).me?.middle).toHaveLength(2)
  })

  it("says what the table plays with", () => {
    expect(playerView(newGame(8), null).mix).toEqual({ wolves: 2, specials: ["thief", "cupid", "littleGirl", "witch", "hunter"], sheriff: true, thief: true, village: false, variants: [], double: "off" })
  })

  it("tells a player when it is their step at night", () => {
    const seer = until(s, "seer")
    expect(playerView(seer, id(s, 2)).me?.turn).toBe(true)
    expect(playerView(seer, id(s, 3)).me?.turn).toBe(false)
    const witch = until(act(act(until(s, "wolves"), { type: "bite", playerId: id(s, 0), target: id(s, 3) }), { type: "bite", playerId: id(s, 1), target: id(s, 3) }), "witch")
    expect(playerView(witch, id(s, 4)).me?.turn).toBe(true)
  })
})
