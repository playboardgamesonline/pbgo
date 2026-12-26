import { viewLog, waitingPlayers } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { elect, newState, nightOf, presidentDiscards, rolesOf, secretsFor, seedOf, withDeck, withPresident, withRoles, withTracks } from "./test-utils"
import type { State } from "./types"
import { playerView } from "./view"

const mentions = (json: string, id: number) => new RegExp(`(^|[^0-9])${id}([^0-9]|$)`).test(json)
const viewers = (s: State) => [...s.seats, null, "stranger"]

describe("who sees what (rules spec, Who sees what)", () => {
  it("shows each player their own role and party, and nobody's else but what the night shows (p. 3)", () => {
    for (let n = 5; n <= 10; n++) {
      const s = newState(n, seedOf(n))
      const roles = rolesOf(s)
      s.seats.forEach((id, seat) => {
        const me = playerView(s, id).me!
        expect(me.role).toEqual({ id: s.roles[seat], role: roles[seat] })
        expect(me.party).toBe(roles[seat] === "liberal" ? "liberal" : "fascist")
        expect(me.knows.map((k) => k.playerId)).toEqual(nightOf(s, seat).map((i) => s.seats[i]))
      })
      expect(playerView(s, null).me).toBeNull()
      expect(playerView(s, "stranger").me).toBeNull()
      expect(playerView(s, null).players.every((p) => p.role === null)).toBe(true)
    }
  })

  it("lets Hitler know the Fascist at 5 and 6 players, and no one from 7 on (p. 3)", () => {
    const five = withRoles(newState(5), ["liberal", "liberal", "fascist", "hitler", "liberal"])
    expect(playerView(five, "dan").me!.knows.map((k) => k.playerId)).toEqual(["cleo"])
    expect(playerView(five, "cleo").me!.knows.map((k) => k.playerId)).toEqual(["dan"])
    const seven = withRoles(newState(7), ["liberal", "liberal", "fascist", "hitler", "liberal", "fascist", "liberal"])
    expect(playerView(seven, "dan").me!.knows).toEqual([])
    expect(playerView(seven, "cleo").me!.knows.map((k) => k.playerId)).toEqual(["dan", "fay"])
    expect(playerView(seven, "ana").me!.knows).toEqual([])
  })

  it("shows the Policies of a session to the government only", () => {
    let s = withPresident(newState(6, seedOf(5)), 0)
    s = elect(s, "bob")
    expect(playerView(s, "ana").me!.hand).toHaveLength(3)
    for (const viewer of ["bob", "cleo"]) expect(playerView(s, viewer).me!.hand).toBeNull()
    s = presidentDiscards(s, GAME.view(s, "ana").me!.hand![0]!.type)
    expect(playerView(s, "bob").me!.hand).toHaveLength(2)
    expect(playerView(s, "ana").me!.hand).toHaveLength(2)
    expect(playerView(s, "cleo").me!.hand).toBeNull()
  })

  it("shows the counts of the piles, never their order", () => {
    const s = newState(5)
    const view = playerView(s, s.seats[0]!)
    expect(view.deck).toBe(17)
    expect(view.discard).toBe(0)
    for (const id of s.deck) expect(mentions(JSON.stringify(view), id)).toBe(false)
  })

  it("reveals every role to everybody once the game is over, never the discarded Policies (open point)", () => {
    const s = elect(withTracks(withPresident(withRoles(newState(5), ["liberal", "liberal", "fascist", "hitler", "liberal"]), 0), 0, 3), "dan")
    expect(s.phase).toBe("over")
    for (const viewer of viewers(s)) {
      const view = playerView(s, viewer)
      expect(view.players.map((p) => p.role?.role)).toEqual(["liberal", "liberal", "fascist", "hitler", "liberal"])
      expect(view.phase).toEqual({ kind: "over", winner: "fascist", how: "hitlerElected" })
      for (const id of s.discard) expect(mentions(JSON.stringify(view), id)).toBe(false)
    }
  })

  it("leaks no secret to any viewer, in a view or in the log, over whole games of absent players", () => {
    for (let i = 0; i < 12; i++) {
      const n = 5 + (i % 6)
      let s = newState(n, seedOf(i))
      for (let moves = 0; moves < 400 && !GAME.isOver(s); moves++) {
        const [next] = waitingPlayers(GAME, s)
        const stepped = GAME.autoPlayStep!(s, next!)
        s = stepped.state
        for (const viewer of viewers(s)) {
          const secrets = secretsFor(s, viewer)
          const view = JSON.stringify(playerView(s, viewer))
          const log = JSON.stringify(viewLog(stepped.events, viewer))
          for (const id of secrets) {
            expect(mentions(view, id), `view of ${viewer}, move ${moves}`).toBe(false)
            expect(mentions(log, id), `log of ${viewer}, move ${moves}`).toBe(false)
          }
        }
      }
    }
    // twelve whole games, each view of each viewer at each move searched for every secret: longer than the default five seconds on a busy machine
  }, 60_000)

  it("gives every viewer the same public part", () => {
    let s = elect(withDeck(withPresident(newState(7, seedOf(8)), 0), ["liberal", "fascist", "fascist"]), "bob")
    s = presidentDiscards(s, "fascist")
    const strip = (viewer: string | null) => ({ ...playerView(s, viewer), me: null })
    for (const viewer of s.seats) expect(strip(viewer)).toEqual(strip(null))
  })
})
