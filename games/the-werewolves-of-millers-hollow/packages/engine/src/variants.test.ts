import { describe, expect, it } from "vitest"
import { autoPlayFor } from "./autoplay"
import { isWolf } from "./machine"
import type { RoleKey } from "./roles"
import { act, id, newGame, rigged, said, seedOf, timeout, until } from "./test-utils"
import type { State } from "./types"
import { playerView } from "./view"

/** A table of 8: two Werewolves in seats 0 and 1, the characters given from seat 2, Simple Villagers after them. */
const table = (characters: RoleKey[], options = {}): State => {
  const roles: RoleKey[] = ["werewolf", "werewolf", ...characters]
  while (roles.length < 8) roles.push("villager")
  return rigged(roles, options)
}

/** Every living Werewolf points at `target`, which ends their step. */
function bite(s: State, target: number): State {
  let state = until(s, "wolves")
  for (const seat of state.seats.flatMap((_, seat) => (state.alive[seat] && isWolf(state, seat) ? [seat] : []))) {
    if (state.phase === "wolves") state = act(state, { type: "bite", playerId: id(state, seat), target: id(state, target) })
  }
  return state
}

/** Every voter of the vote votes against `target`. */
function lynch(s: State, target: number): State {
  let state = until(s, "vote")
  for (const voter of Object.keys(state.votes)) {
    if (state.phase !== "vote") break
    const seat = state.seats.indexOf(voter)
    state = act(state, { type: "vote", playerId: voter, target: seat === target ? null : id(state, target) })
  }
  return state
}

/** The chooser clears every player still standing but `last`, in seat order. */
function chain(s: State, last: number): State {
  let state = s
  while (state.phase === "chain") {
    const next = state.standing.find((seat) => seat !== last && seat !== state.chooser)!
    state = act(state, { type: "vote", playerId: id(state, state.chooser!), target: id(state, next) })
  }
  return state
}

describe('"It surely isn\'t him!" (New Moon p. 9)', () => {
  it("lets the player at the left of the last one who died open the chain, and condemns the last one standing", () => {
    let s = until(bite(table([], { chain: true }), 4), "debate")
    expect(s.alive[4]).toBe(false)
    s = until(s, "chain")
    expect(s.chooser).toBe(5)
    expect(s.standing).toEqual([0, 1, 2, 3, 5, 6, 7])
    expect(playerView(s, id(s, 5)).me?.canVote).toBe(true)
    expect(playerView(s, id(s, 6)).me?.canVote).toBe(false)
    expect(() => act(s, { type: "vote", playerId: id(s, 6), target: id(s, 2) })).toThrow("NOT_YOUR_TURN")
    expect(() => act(s, { type: "vote", playerId: id(s, 5), target: id(s, 5) })).toThrow("INVALID_TARGET")
    expect(() => act(s, { type: "vote", playerId: id(s, 5), target: id(s, 4) })).toThrow("INVALID_TARGET")
    const step = said(s, { type: "vote", playerId: id(s, 5), target: id(s, 2) })
    expect(step.events.map((entry) => entry.event)).toContainEqual({ type: "cleared", seat: 2, by: 5 })
    s = step.state
    expect(s.chooser).toBe(2)
    // the first chooser stays standing: someone has to clear them
    expect(s.standing).toContain(5)
    s = chain(s, 7)
    expect(s.alive[7]).toBe(false)
    expect(s.night).toBe(2)
  })

  it("draws a cleared player when the chooser lets the clock run out, or is away", () => {
    let s = until(until(bite(table([], { chain: true }), 4), "debate"), "chain")
    const standing = s.standing.length
    s = timeout(s)
    expect(s.standing.length).toBe(standing - 1)
    s = autoPlayFor(s, id(s, s.chooser!))
    expect(s.standing.length).toBe(standing - 2)
  })

  it("keeps the Innkeeper the Tavern protects out of the chain", () => {
    let s = table([], { chain: true, village: true })
    s = { ...s, homes: [-1, -1, -1, 5, -1, -1, -1, -1], used: s.seats.map(() => false) }
    s = until(until(bite(s, 4), "debate"), "chain")
    expect(s.standing).not.toContain(3)
  })
})

describe("the Writing on the Wall (New Moon p. 10)", () => {
  it("reads every line in a random order, with no name, before the night", () => {
    let s = until(bite(table([], { wall: true }), 4), "debate")
    s = lynch(s, 7)
    expect(s.phase).toBe("wall")
    expect(Object.keys(s.lines)).toHaveLength(6)
    s = act(s, { type: "write", playerId: id(s, 0), text: "  The baker   lies  " })
    expect(playerView(s, id(s, 0)).me?.wrote).toBe(true)
    expect(playerView(s, id(s, 0)).players[0]!.done).toBe(true)
    expect(() => act(s, { type: "write", playerId: id(s, 4), text: "boo" })).toThrow("NOT_YOUR_TURN")
    expect(() => act(s, { type: "write", playerId: id(s, 1), text: "x".repeat(500) })).toThrow(expect.objectContaining({ code: "INVALID_TEXT" }))
    s = act(s, { type: "write", playerId: id(s, 1), text: "Watch seat 3" })
    s = act(s, { type: "write", playerId: id(s, 2), text: null })
    s = act(s, { type: "write", playerId: id(s, 3), text: "" })
    s = act(s, { type: "write", playerId: id(s, 5), text: "Not me" })
    const step = said(s, { type: "write", playerId: id(s, 6), text: "I love you all" })
    const wall = step.events.find((entry) => entry.event.type === "wall")!
    expect(wall.to).toBeUndefined()
    expect(wall.event.type === "wall" && [...wall.event.lines].sort()).toEqual(["I love you all", "Not me", "The baker lies", "Watch seat 3"])
    expect(step.state.night).toBe(2)
    expect(step.state.lines).toEqual({})
  })

  it("is read when the clock runs out, with the lines written so far", () => {
    let s = lynch(until(bite(table([], { wall: true }), 4), "debate"), 7)
    s = act(s, { type: "write", playerId: id(s, 0), text: "Hurry" })
    expect(timeout(s).night).toBe(2)
  })
})

describe("Lycanthropic Trance (New Moon p. 20)", () => {
  it("mesmerizes the victim, who stays alive with no power; only the victim and the Werewolves know", () => {
    let s = until(bite(table(["seer"], { trance: true }), 2), "debate")
    expect(s.alive[2]).toBe(true)
    expect(s.mesmerized[2]).toBe(true)
    expect(playerView(s, id(s, 0)).me?.mesmerized).toEqual([id(s, 2)])
    expect(playerView(s, id(s, 2)).me?.mesmerized).toEqual([id(s, 2)])
    expect(playerView(s, id(s, 3)).me?.mesmerized).toEqual([])
    s = until(lynch(s, 7), "seer")
    // the Seer is mesmerized: their step comes, with nobody to act
    expect(playerView(s, id(s, 2)).me?.turn).toBe(false)
  })

  it("does not let the Werewolves choose a mesmerized player again", () => {
    let s = until(bite(table([], { trance: true }), 2), "debate")
    s = until(lynch(s, 7), "wolves")
    expect(() => act(s, { type: "bite", playerId: id(s, 0), target: id(s, 2) })).toThrow("INVALID_TARGET")
  })

  it("kills every mesmerized player once one of them is lynched", () => {
    let s = until(bite(table([], { trance: true }), 2), "debate")
    s = until(lynch(s, 7), "wolves")
    s = until(bite(s, 3), "debate")
    expect(s.mesmerized[3]).toBe(true)
    s = lynch(s, 2)
    expect(s.alive[2]).toBe(false)
    expect(s.alive[3]).toBe(false)
  })

  it("lets the Werewolves win once they mesmerize the second-to-last Villager", () => {
    let s = table([], { trance: true })
    s = { ...s, mesmerized: [false, false, true, true, true, true, false, false] }
    s = until(bite(s, 6), "over")
    expect(s.winner).toBe("werewolves")
    expect(s.alive[7]).toBe(true)
  })
})

describe("Double You (New Moon p. 11)", () => {
  const sides = (s: State) => s.seats.map((_, seat) => isWolf(s, seat))

  it("shows every character and hides the side card in the small complication", () => {
    const s = newGame(9, { double: "small" })
    expect(s.duo).toHaveLength(9)
    expect(s.middle).toEqual([])
    expect(new Set(s.held.map((card) => s.cards[card])).size).toBeGreaterThan(5)
    expect(sides(s).filter(Boolean)).toHaveLength(2)
    const view = playerView(s, id(s, 0))
    expect(view.players.every((p) => p.card !== null)).toBe(true)
    expect(view.players.filter((p) => p.second !== null).map((p) => p.id)).toEqual([id(s, 0)])
    expect(view.me?.second).not.toBeNull()
    expect(view.mix.double).toBe("small")
    expect(view.mix.specials).not.toContain("thief")
  })

  it("hides both cards in the great complication, and one Werewolf card of the two makes a Werewolf", () => {
    const s = newGame(10, { double: "great" })
    const view = playerView(s, id(s, 0))
    expect(view.players.filter((p) => p.card !== null).map((p) => p.id)).toEqual([id(s, 0)])
    for (const [seat] of s.seats.entries()) {
      const wolf = [s.held[seat]!, s.duo[seat]!].some((card) => s.cards[card] === 0)
      expect(isWolf(s, seat)).toBe(wolf)
    }
  })

  it("lets a player use the power of either card", () => {
    // a deal where the Seer is somebody's second card
    const seerOn = (state: State) => state.seats.findIndex((_, seat) => state.cards[state.duo[seat]!] === 2)
    let s = Array.from({ length: 40 }, (_, i) => newGame(8, { double: "great" }, seedOf(i))).find((state) => seerOn(state) >= 0)!
    const seer = seerOn(s)
    s = until(s, "seer")
    expect(playerView(s, id(s, seer)).me?.turn).toBe(true)
    const target = seer === 0 ? 1 : 0
    const step = said(s, { type: "see", playerId: id(s, seer), target: id(s, target) })
    const seen = step.events.find((entry) => entry.event.type === "seen")!.event
    expect(seen.type === "seen" && seen.second).toBeTruthy()
  })
})
