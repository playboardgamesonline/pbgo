import { stepOf } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { playerView } from "./view"
import {
  chancellorEnacts,
  elect,
  enactRound,
  idAt,
  newState,
  nominate,
  parties,
  play,
  presidentDiscards,
  problems,
  refusal,
  seedOf,
  voteAll,
  waiting,
  withDeck,
  withPresident,
  withRoles,
  withTracks,
} from "./test-utils"
import type { State } from "./types"

/** The first player the President may nominate, in seat order. */
const firstEligible = (s: State): string => {
  const phase = GAME.view(s, null).phase
  if (phase.kind !== "nominate") throw new Error(`No nomination in phase ${phase.kind}`)
  return phase.eligible[0]!
}

/** Five players, ana to eva, with known roles, ana Presidential Candidate. */
const five = (): State => withPresident(withRoles(newState(5, seedOf(1)), ["liberal", "liberal", "fascist", "hitler", "liberal"]), 0)
/** Seven players: ana is President. */
const seven = (): State => withPresident(withRoles(newState(7, seedOf(2)), ["liberal", "liberal", "fascist", "hitler", "liberal", "fascist", "liberal"]), 0)

describe("the nomination (pp. 3-4)", () => {
  it("waits for the Presidential Candidate alone", () => {
    expect(waiting(five())).toEqual(["ana"])
    expect(refusal(() => nominate({ ...five(), president: 0 }, "ana"))).toBe("INVALID_TARGET")
    expect(refusal(() => play(five(), { type: "nominate", playerId: "bob", chancellor: "cleo" }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => play(five(), { type: "nominate", playerId: "ana", chancellor: "nobody" }))).toBe("INVALID_TARGET")
    expect(refusal(() => play(five(), { type: "nominate", playerId: "zed", chancellor: "bob" } as never))).toBe("UNKNOWN_PLAYER")
  })

  it("opens a vote of every living player, the candidates included", () => {
    const s = nominate(five(), "cleo")
    expect(s.phase).toBe("vote")
    expect(s.chancellor).toBe(2)
    expect(waiting(s)).toEqual(["ana", "bob", "cleo", "dan", "eva"])
  })

  it("bars the last elected President and Chancellor from the Chancellorship, never from the presidency (p. 3)", () => {
    let s = seven()
    s = enactRound(s, "bob", "liberal")
    // the placard passed to bob, the last Chancellor: he may be President, and may not nominate ana (last President) nor himself
    expect(s.president).toBe(1)
    expect(refusal(() => nominate(s, "ana"))).toBe("TERM_LIMITED")
    expect(GAME.view(s, null).phase).toEqual({ kind: "nominate", eligible: ["cleo", "dan", "eva", "fay", "gus"] })
    expect(playerView(s, null).players.filter((p) => p.termLimited).map((p) => p.id)).toEqual(["ana", "bob"])
  })

  it("follows the last government elected, not the last pair nominated (p. 3)", () => {
    let s = enactRound(seven(), "bob", "liberal")
    // bob nominates cleo, who is voted down: the limits stay on ana and bob
    s = voteAll(nominate(s, "cleo"), false)
    expect(s.president).toBe(2)
    expect(refusal(() => nominate(s, "bob"))).toBe("TERM_LIMITED")
    expect(refusal(() => nominate(s, "ana"))).toBe("TERM_LIMITED")
  })

  it("bars only the last Chancellor once five players or fewer are left (p. 4)", () => {
    const s = enactRound(five(), "bob", "liberal")
    expect(s.president).toBe(1)
    // bob may not name himself; ana, the last President, may be named at five players
    expect(nominate(s, "ana").chancellor).toBe(0)
  })

  it("counts the living players for that: a game of seven with two executed eases the limit (open point)", () => {
    let s = enactRound(seven(), "bob", "liberal")
    s = { ...s, executed: [5, 6] }
    expect(nominate(s, "ana").chancellor).toBe(0)
  })

  it("never nominates an executed player (p. 5)", () => {
    const s = { ...five(), executed: [4] }
    expect(refusal(() => nominate(s, "eva"))).toBe("INVALID_TARGET")
  })
})

describe("the vote (p. 4)", () => {
  it("keeps every vote hidden until the last, then reveals them together in the step of the last vote", () => {
    let s = nominate(five(), "cleo")
    s = play(s, { type: "vote", playerId: "bob", ja: false })
    const seen = playerView(s, "ana")
    expect(seen.phase).toEqual({ kind: "vote", voted: ["bob"] })
    expect(seen.ballots).toBeNull()
    expect(JSON.stringify(playerView(s, "cleo"))).not.toContain('"ja":false')
    expect(waiting(s)).toEqual(["ana", "cleo", "dan", "eva"])
    for (const id of ["ana", "cleo", "dan"]) s = play(s, { type: "vote", playerId: id, ja: true })
    const last = stepOf(GAME, s, { type: "vote", playerId: "eva", ja: false })
    const election = last.events.find((e) => e.event.kind === "election")!
    expect(election.to).toBeUndefined()
    expect(election.event).toEqual({ kind: "election", elected: true, ballots: [
      { player: "ana", ja: true }, { player: "bob", ja: false }, { player: "cleo", ja: true }, { player: "dan", ja: true }, { player: "eva", ja: false },
    ] })
    expect(playerView(last.state, null).ballots!.map((b) => b.ja)).toEqual([true, false, true, true, false])
  })

  it("elects on a majority of Ja!, and fails on a tie or a majority of Nein", () => {
    const elected = voteAll(nominate(five(), "cleo"), { ana: true, bob: true, cleo: true, dan: false, eva: false })
    expect(elected.phase).toBe("president")
    const failed = voteAll(nominate(five(), "cleo"), { ana: true, bob: true, cleo: false, dan: false, eva: false })
    expect(failed.phase).toBe("nominate")
    expect(failed.tracker).toBe(1)
    // a tie: six players, three and three
    const six = withPresident(newState(6, seedOf(4)), 0)
    const tie = voteAll(nominate(six, "bob"), { ana: true, bob: true, cleo: true, dan: false, eva: false, fay: false })
    expect(tie.phase).toBe("nominate")
    expect(tie.tracker).toBe(1)
  })

  it("takes a vote once: it is final", () => {
    const s = play(nominate(five(), "cleo"), { type: "vote", playerId: "bob", ja: true })
    expect(refusal(() => play(s, { type: "vote", playerId: "bob", ja: false }))).toBe("ALREADY_VOTED")
    expect(refusal(() => play(s, { type: "vote", playerId: "dan", ja: "yes" } as never))).toBe("INVALID_CHOICE")
  })

  it("is not cast by an executed player (p. 5)", () => {
    const s = nominate({ ...five(), executed: [4] }, "cleo")
    expect(waiting(s)).toEqual(["ana", "bob", "cleo", "dan"])
    expect(refusal(() => play(s, { type: "vote", playerId: "eva", ja: true }))).toBe("NOT_YOUR_TURN")
  })

  it("moves the placard clockwise after a failed vote, to the next living player (p. 3, open point)", () => {
    let s = voteAll(nominate(five(), "cleo"), false)
    expect(s.president).toBe(1)
    s = { ...s, executed: [2] }
    s = voteAll(nominate(s, "dan"), false)
    expect(s.president).toBe(3)
  })
})

describe("the Election Tracker (p. 4)", () => {
  it("enacts the top Policy on the third failure in a row, with no power, and forgets the term limits", () => {
    // four Fascist Policies enacted: the fifth grants an Execution, which chaos ignores
    let s = withTracks(enactRound(five(), "bob", "liberal"), 0, 3)
    s = withDeck(s, ["fascist"])
    expect(s.lastElected).not.toBeNull()
    s = voteAll(nominate(s, "cleo"), false)
    s = voteAll(nominate(s, "dan"), false)
    expect(s.tracker).toBe(2)
    const third = stepOf(GAME, nominate(s, "eva"), { type: "vote", playerId: "ana", ja: false })
    let after = third.state
    for (const id of waiting(after)) after = play(after, { type: "vote", playerId: id, ja: false })
    expect(after.fascist).toHaveLength(4)
    expect(after.tracker).toBe(0)
    expect(after.lastElected).toBeNull()
    expect(after.phase).toBe("nominate")
    // nobody is term-limited at the next election
    expect(GAME.view(after, null).players.some((p) => p.termLimited)).toBe(false)
  })

  it("resets when a government enacts a Policy", () => {
    let s = voteAll(nominate(five(), "cleo"), false)
    expect(s.tracker).toBe(1)
    s = enactRound(s, "cleo", "liberal")
    expect(s.tracker).toBe(0)
  })

  it("wins for a team when chaos enacts its last Policy", () => {
    let s = withDeck(withTracks(five(), 4, 0), ["liberal"])
    for (let i = 0; i < 3; i++) s = voteAll(nominate(s, firstEligible(s)), false)
    expect(s.phase).toBe("over")
    expect(s.ending).toBe("liberalPolicies")
  })
})

describe("Hitler elected Chancellor (p. 4)", () => {
  it("wins for the Fascists once three Fascist Policies are enacted", () => {
    const s = elect(withTracks(five(), 0, 3), "dan")
    expect(s.phase).toBe("over")
    expect(s.ending).toBe("hitlerElected")
    expect(GAME.view(s, null).results!.winners).toEqual(["cleo", "dan"])
  })

  it("does not before, and tells nobody", () => {
    const s = elect(withTracks(five(), 0, 2), "dan")
    expect(s.phase).toBe("president")
    expect(s.notHitler).toEqual([])
  })

  it("shows everybody that a Chancellor elected in the danger zone is not Hitler", () => {
    const s = elect(withTracks(five(), 0, 3), "bob")
    expect(s.phase).toBe("president")
    expect(playerView(s, null).players.find((p) => p.id === "bob")!.notHitler).toBe(true)
  })
})

describe("the Legislative Session (p. 4)", () => {
  it("draws three for the President, hands two to the Chancellor, enacts one and discards the others", () => {
    let s = elect(withDeck(five(), ["liberal", "fascist", "fascist"]), "cleo")
    expect(parties(s, s.hand)).toEqual(["liberal", "fascist", "fascist"])
    expect(waiting(s)).toEqual(["ana"])
    expect(s.deck).toHaveLength(14)
    s = presidentDiscards(s, "fascist")
    expect(s.phase).toBe("chancellor")
    expect(parties(s, s.hand)).toEqual(["liberal", "fascist"])
    expect(waiting(s)).toEqual(["cleo"])
    s = chancellorEnacts(s, "liberal")
    expect(parties(s, s.liberal)).toEqual(["liberal"])
    expect(parties(s, s.discard)).toEqual(["fascist", "fascist"])
    expect(s.hand).toEqual([])
    expect(s.lastElected).toEqual({ president: 0, chancellor: 2 })
    expect(s.president).toBe(1)
    expect(problems(s)).toEqual([])
  })

  it("refuses a Policy the player does not hold, the wrong office and the wrong moment", () => {
    const s = elect(five(), "cleo")
    const other = s.deck[0]!
    expect(refusal(() => play(s, { type: "discard", playerId: "ana", policy: other }))).toBe("UNKNOWN_CARD")
    expect(refusal(() => play(s, { type: "discard", playerId: "cleo", policy: s.hand[0]! }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => play(s, { type: "enact", playerId: "cleo", policy: s.hand[0]! }))).toBe("INVALID_PHASE")
    expect(refusal(() => play(s, { type: "vote", playerId: "bob", ja: true }))).toBe("INVALID_PHASE")
  })

  it("reshuffles the deck with the discard when fewer than three are left after a session, under new ids (pp. 4-5)", () => {
    let s = five()
    // four sessions leave 5 Policies in the deck; the fifth leaves 2, and the deck is reshuffled at its end
    for (const party of ["liberal", "fascist", "liberal", "fascist"] as const) s = enactRound(s, firstEligible(s), party)
    expect(s.deck).toHaveLength(5)
    const hidden = [...s.deck, ...s.discard]
    const ready = presidentDiscards(elect(withDeck(s, ["liberal", "liberal", "liberal"]), firstEligible(s)), "liberal")
    const { state, events } = stepOf(GAME, ready, { type: "enact", playerId: idAt(ready, ready.chancellor!), policy: ready.hand[0]! })
    expect(state.deck).toHaveLength(12)
    expect(state.discard).toEqual([])
    expect(state.deck.length + state.liberal.length + state.fascist.length).toBe(17)
    // every tile that went back into hiding holds an id nobody has seen
    for (const id of hidden) expect(state.deck).not.toContain(id)
    expect(events.map((e) => e.event.kind)).toContain("reshuffled")
    expect(problems(state)).toEqual([])
  })

  it("passes the placard after the session, and the ballots stay face up until the next vote", () => {
    const s = enactRound(five(), "cleo", "liberal")
    expect(idAt(s, s.president)).toBe("bob")
    expect(playerView(s, "eva").ballots).not.toBeNull()
  })
})
