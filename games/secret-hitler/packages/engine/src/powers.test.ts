import { stepOf, viewLog } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { playerView } from "./view"
import { enactRound, idAt, newState, nominate, parties, play, refusal, seedOf, voteAll, waiting, withDeck, withPresident, withRoles, withTracks } from "./test-utils"
import type { State } from "./types"

/** Five players, ana to eva, with known roles: cleo the Fascist, dan Hitler. ana is President. */
const five = (): State => withPresident(withRoles(newState(5, seedOf(1)), ["liberal", "liberal", "fascist", "hitler", "liberal"]), 0)
/** Seven players: cleo and fay Fascists, dan Hitler. */
const seven = (): State => withPresident(withRoles(newState(7, seedOf(2)), ["liberal", "liberal", "fascist", "hitler", "liberal", "fascist", "liberal"]), 0)
/** Nine players: cleo, fay and hal Fascists, dan Hitler. */
const nine = (): State => withPresident(withRoles(newState(9, seedOf(3)), ["liberal", "liberal", "fascist", "hitler", "liberal", "fascist", "liberal", "fascist", "liberal"]), 0)

/** The table with `already` Fascist Policies enacted, then a session in which ana and bob enact one more. */
const fascistSession = (state: State, already: number): State => enactRound(withTracks(state, 0, already), "bob", "fascist")

describe("the powers of each track (open point: the publisher's boards, p. 5)", () => {
  const cases: [string, () => State, (string | null)[]][] = [
    ["5-6", five, [null, null, "peek", "execution", "execution"]],
    ["7-8", seven, [null, "investigate", "specialElection", "execution", "execution"]],
    ["9-10", nine, ["investigate", "investigate", "specialElection", "execution", "execution"]],
  ]
  for (const [range, table, powers] of cases) {
    it(`grants at ${range} players: ${powers.join(", ")}`, () => {
      powers.forEach((power, already) => {
        const s = fascistSession(table(), already)
        expect(s.phase).toBe(power ?? "nominate")
        if (power !== null) expect(waiting(s)).toEqual(["ana"])
      })
    })
  }

  it("grants nothing for a Liberal Policy", () => {
    const s = enactRound(withTracks(five(), 0, 2), "bob", "liberal")
    expect(s.phase).toBe("nominate")
  })

  it("shows the track of the table to everybody", () => {
    expect(playerView(seven(), null).track).toEqual({ key: "medium", powers: [null, "investigate", "specialElection", "execution", "execution"] })
  })
})

describe("Investigate Loyalty (p. 5)", () => {
  const ready = () => fascistSession(seven(), 1)

  it("shows the President alone the Party Membership, never the role: Hitler shows Fascist", () => {
    const { state, events } = stepOf(GAME, ready(), { type: "investigate", playerId: "ana", target: "dan" })
    expect(playerView(state, "ana").me!.investigations).toEqual([{ target: "dan", party: "fascist" }])
    expect(playerView(state, "bob").me!.investigations).toEqual([])
    expect(playerView(state, null).investigations).toEqual([{ by: "ana", target: "dan" }])
    expect(playerView(state, null).players.find((p) => p.id === "dan")!.investigated).toBe(true)
    expect(viewLog(events, "ana")).toContainEqual({ kind: "investigated", president: "ana", target: "dan", party: "fascist" })
    expect(viewLog(events, "dan")).toContainEqual({ kind: "investigated", president: "ana", target: "dan" })
    expect(JSON.stringify(playerView(state, "ana").me!.investigations)).not.toContain("hitler")
    // the round goes on from the President's left
    expect(state.phase).toBe("nominate")
    expect(state.president).toBe(1)
  })

  it("refuses the President themselves, an executed player and a player investigated already", () => {
    expect(refusal(() => play(ready(), { type: "investigate", playerId: "ana", target: "ana" }))).toBe("INVALID_TARGET")
    expect(refusal(() => play({ ...ready(), executed: [4] }, { type: "investigate", playerId: "ana", target: "eva" }))).toBe("INVALID_TARGET")
    const twice = { ...ready(), investigations: [{ by: 6, target: 4 }] }
    expect(refusal(() => play(twice, { type: "investigate", playerId: "ana", target: "eva" }))).toBe("ALREADY_INVESTIGATED")
    expect(refusal(() => play(ready(), { type: "investigate", playerId: "bob", target: "eva" }))).toBe("NOT_YOUR_TURN")
  })

  it("never lists a player investigated already among the targets", () => {
    const twice = { ...ready(), investigations: [{ by: 6, target: 4 }] }
    expect(playerView(twice, null).phase).toEqual({ kind: "investigate", targets: ["bob", "cleo", "dan", "fay", "gus"] })
  })
})

describe("Call Special Election (p. 5)", () => {
  const ready = () => fascistSession(seven(), 2)

  it("makes any other player the next candidate, a term-limited one included, then the presidency goes back to the caller's left", () => {
    let s = play(ready(), { type: "specialElection", playerId: "ana", target: "bob" })
    expect(s.president).toBe(1)
    expect(s.phase).toBe("nominate")
    expect(s.rotation).toBe(0)
    s = enactRound(s, "cleo", "liberal")
    // bob, on ana's left, runs again: twice in a row
    expect(s.president).toBe(1)
  })

  it("goes back to the caller's left even when the special government fails (open point)", () => {
    let s = play(ready(), { type: "specialElection", playerId: "ana", target: "eva" })
    s = voteAll(nominate(s, "cleo"), false)
    expect(s.president).toBe(1)
  })

  it("refuses the President themselves", () => {
    expect(refusal(() => play(ready(), { type: "specialElection", playerId: "ana", target: "ana" }))).toBe("INVALID_TARGET")
  })
})

describe("Policy Peek (p. 5)", () => {
  const ready = () => fascistSession(withDeck(five(), []), 2)

  it("shows the President alone the top three, in order, until they are done; the deck is unchanged", () => {
    const s = ready()
    expect(s.phase).toBe("peek")
    const top = s.deck.slice(0, 3)
    expect(playerView(s, "ana").me!.peek!.map((p) => p.id)).toEqual(top)
    for (const viewer of ["bob", "cleo", null]) expect(playerView(s, viewer).me?.peek ?? null).toBeNull()
    for (const viewer of ["bob", "cleo", null]) for (const id of top) expect(JSON.stringify(playerView(s, viewer))).not.toMatch(new RegExp(`[^0-9]${id}[^0-9]`))
    expect(refusal(() => play(s, { type: "endPeek", playerId: "bob" }))).toBe("NOT_YOUR_TURN")
    const done = play(s, { type: "endPeek", playerId: "ana" })
    expect(done.deck).toEqual(s.deck)
    expect(done.phase).toBe("nominate")
    expect(playerView(done, "ana").me!.peek).toBeNull()
  })

  it("tells the President which in the log, and the others only that they looked", () => {
    const before = enactRound(withTracks(five(), 0, 2), "bob", "fascist")
    expect(before.phase).toBe("peek")
    const s = withTracks(five(), 0, 2)
    const elected = voteAll(nominate(withDeck(s, ["fascist", "fascist", "fascist"]), "bob"), true)
    const handed = play(elected, { type: "discard", playerId: "ana", policy: elected.hand[0]! })
    const { state, events } = stepOf(GAME, handed, { type: "enact", playerId: "bob", policy: handed.hand[0]! })
    const peeked = viewLog(events, "ana").find((e) => e.kind === "peeked") as { policies: { id: number }[] }
    expect(peeked.policies.map((p) => p.id)).toEqual(state.deck.slice(0, 3))
    expect(viewLog(events, "cleo")).toContainEqual({ kind: "peeked", president: "ana" })
    expect(parties(state, state.deck.slice(0, 3))).toHaveLength(3)
  })
})

describe("Execution (p. 5)", () => {
  const ready = () => fascistSession(five(), 3)

  it("wins for the Liberals at once when Hitler is executed", () => {
    const s = play(ready(), { type: "execute", playerId: "ana", target: "dan" })
    expect(s.phase).toBe("over")
    expect(s.ending).toBe("hitlerExecuted")
    expect(GAME.view(s, null).results!.winners).toEqual(["ana", "bob", "eva"])
  })

  it("otherwise takes the player out of the game, without telling their team, and the round goes on", () => {
    const s = play(ready(), { type: "execute", playerId: "ana", target: "cleo" })
    expect(s.phase).toBe("nominate")
    const seen = playerView(s, "bob")
    expect(seen.players.find((p) => p.id === "cleo")).toEqual({ id: "cleo", alive: false, termLimited: false, investigated: false, notHitler: true, role: null })
    // cleo cannot vote, run or be nominated
    const voting = nominate(s, "eva")
    expect(waiting(voting)).toEqual(["ana", "bob", "dan", "eva"])
    expect(refusal(() => nominate(s, "cleo"))).toBe("INVALID_TARGET")
  })

  it("passes the presidency over an executed player (open point)", () => {
    // bob is President; ana's left is bob, then cleo, whom the next President passes over
    let s = play(ready(), { type: "execute", playerId: "ana", target: "cleo" })
    expect(idAt(s, s.president)).toBe("bob")
    s = voteAll(nominate(s, "eva"), false)
    expect(idAt(s, s.president)).toBe("dan")
  })

  it("refuses the President themselves and an executed player", () => {
    expect(refusal(() => play(ready(), { type: "execute", playerId: "ana", target: "ana" }))).toBe("INVALID_TARGET")
    expect(refusal(() => play({ ...ready(), executed: [4] }, { type: "execute", playerId: "ana", target: "eva" }))).toBe("INVALID_TARGET")
  })
})
