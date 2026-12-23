import { playFor, playOn, playStepFor, waitingPlayers } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { elect, newState, nominate, parties, play, presidentDiscards, problems, refusal, seedOf, waiting, withDeck, withPresident, withRoles, withTracks } from "./test-utils"
import type { State } from "./types"

/** Five players, cleo the Fascist and dan Hitler; ana is President. */
const five = (): State => withPresident(withRoles(newState(5, seedOf(1)), ["liberal", "liberal", "fascist", "hitler", "liberal"]), 0)

describe("playing for an absent player (open point: a fixed, neutral move)", () => {
  it("nominates the first eligible player clockwise from the President", () => {
    expect(playFor(GAME, five(), "ana").chancellor).toBe(1)
    const limited = { ...withPresident(five(), 2), lastElected: { president: 0, chancellor: 3 } }
    expect(playFor(GAME, limited, "cleo").chancellor).toBe(4)
  })

  it("votes Nein, and only for the player played for", () => {
    const s = nominate(five(), "bob")
    const played = playFor(GAME, s, "cleo")
    expect(played.votes.cleo).toBe(false)
    expect(waiting(played)).toEqual(["ana", "bob", "dan", "eva"])
    expect(() => playFor(GAME, played, "cleo")).toThrow(expect.objectContaining({ code: "NOT_WAITING" }))
  })

  it("discards the first Policy dealt, as President and as Chancellor, and asks no veto", () => {
    let s = elect(withDeck(withTracks(five(), 0, 5), ["liberal", "fascist", "fascist"]), "bob")
    s = playFor(GAME, s, "ana")
    expect(parties(s, s.discard.slice(-1))).toEqual(["liberal"])
    expect(parties(s, s.hand)).toEqual(["fascist", "fascist"])
    const enacted = playFor(GAME, presidentDiscards(elect(withDeck(five(), ["liberal", "fascist", "liberal"]), "bob"), "fascist"), "bob")
    // the Chancellor held liberal, liberal: discards the first, enacts the second
    expect(parties(enacted, enacted.liberal)).toEqual(["liberal"])
  })

  it("refuses a veto for an absent President", () => {
    let s = presidentDiscards(elect(withDeck(withTracks(five(), 0, 5), ["liberal", "fascist", "fascist"]), "bob"), "fascist")
    s = play(s, { type: "veto", playerId: "bob" })
    s = playFor(GAME, s, "ana")
    expect(s.phase).toBe("chancellor")
    expect(s.vetoRefused).toBe(true)
  })

  it("uses a power on the first player clockwise it may choose, and ends a Policy Peek", () => {
    const execution = elect(withDeck(withTracks(five(), 0, 3), ["fascist", "fascist", "fascist"]), "bob")
    let s = presidentDiscards(execution, "fascist")
    s = play(s, { type: "enact", playerId: "bob", policy: s.hand[0]! })
    expect(s.phase).toBe("execution")
    expect(playFor(GAME, s, "ana").executed).toEqual([1])
    let peek = presidentDiscards(elect(withDeck(withTracks(five(), 0, 2), ["fascist", "fascist", "fascist"]), "bob"), "fascist")
    peek = play(peek, { type: "enact", playerId: "bob", policy: peek.hand[0]! })
    expect(peek.phase).toBe("peek")
    expect(playFor(GAME, peek, "ana").phase).toBe("nominate")
  })

  it("refuses anybody the game does not wait for", () => {
    expect(refusal(() => GAME.autoPlayFor!(five(), "bob"))).toBe("NOT_WAITING")
    expect(refusal(() => GAME.autoPlayFor!(five(), "stranger"))).toBe("NOT_WAITING")
  })

  it("plays a whole table of absent players to its end, at every size, and the same way twice", () => {
    for (let i = 0; i < 24; i++) {
      const n = 5 + (i % 6)
      const start = newState(n, seedOf(i))
      const end = playOn(GAME, start, 3000)
      expect(GAME.isOver(end)).toBe(true)
      expect(problems(end)).toEqual([])
      expect(playOn(GAME, start, 3000)).toEqual(end)
    }
  })

  it("says in the log what it played, as a move would", () => {
    let s = newState(6, seedOf(9))
    for (let k = 0; k < 40 && !GAME.isOver(s); k++) {
      const [next] = waitingPlayers(GAME, s)
      const stepped = playStepFor(GAME, s, next!)
      expect(stepped.state).toEqual(playFor(GAME, s, next!))
      s = stepped.state
    }
  })
})
