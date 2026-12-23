import { describe, expect, it } from "vitest"
import { playerView } from "./view"
import { elect, newState, nominate, parties, play, presidentDiscards, refusal, seedOf, voteAll, waiting, withDeck, withPresident, withRoles, withTracks } from "./test-utils"
import type { State } from "./types"

/** Five players, cleo the Fascist and dan Hitler; ana is President; `fascist` Fascist Policies enacted. */
const table = (fascist: number): State => withPresident(withTracks(withRoles(newState(5, seedOf(1)), ["liberal", "liberal", "fascist", "hitler", "liberal"]), 0, fascist), 0)
/** A session with the veto unlocked: bob, Chancellor, holds a Liberal and a Fascist Policy. */
const session = (state: State = table(5)): State => presidentDiscards(elect(withDeck(state, ["liberal", "fascist", "fascist"]), "bob"), "fascist")

describe("the Veto Power (p. 6)", () => {
  it("is locked before the fifth Fascist Policy", () => {
    const s = session(table(4))
    expect(refusal(() => play(s, { type: "veto", playerId: "bob" }))).toBe("VETO_LOCKED")
    expect(playerView(s, null).phase).toEqual({ kind: "chancellor", vetoUnlocked: false, vetoRefused: false })
  })

  it("lets the Chancellor ask, and the President answer", () => {
    const s = play(session(), { type: "veto", playerId: "bob" })
    expect(s.phase).toBe("veto")
    expect(waiting(s)).toEqual(["ana"])
    expect(refusal(() => play(s, { type: "answerVeto", playerId: "bob", agree: true }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => play(s, { type: "answerVeto", playerId: "ana", agree: "yes" } as never))).toBe("INVALID_CHOICE")
    // both members of the government see the two Policies while the President decides
    expect(parties(s, playerView(s, "ana").me!.hand!.map((p) => p.id))).toEqual(["liberal", "fascist"])
    expect(playerView(s, "cleo").me!.hand).toBeNull()
  })

  it("agreed: both Policies are discarded, the Election Tracker advances and the government is term-limited (open point)", () => {
    const before = session()
    const discard = before.discard.length
    const s = play(play(before, { type: "veto", playerId: "bob" }), { type: "answerVeto", playerId: "ana", agree: true })
    expect(s.discard.length).toBe(discard + 2)
    expect(s.tracker).toBe(1)
    expect(s.fascist).toHaveLength(5)
    expect(s.phase).toBe("nominate")
    expect(s.president).toBe(1)
    expect(s.lastElected).toEqual({ president: 0, chancellor: 1 })
  })

  it("refused: the Chancellor must enact, and cannot ask again", () => {
    const s = play(play(session(), { type: "veto", playerId: "bob" }), { type: "answerVeto", playerId: "ana", agree: false })
    expect(s.phase).toBe("chancellor")
    expect(playerView(s, null).phase).toEqual({ kind: "chancellor", vetoUnlocked: true, vetoRefused: true })
    expect(refusal(() => play(s, { type: "veto", playerId: "bob" }))).toBe("VETO_REFUSED")
    const enacted = play(s, { type: "enact", playerId: "bob", policy: s.hand[0]! })
    expect(enacted.liberal).toHaveLength(1)
  })

  it("brings chaos when it is the third failure in a row (open point)", () => {
    let s = table(5)
    s = voteAll(nominate(s, "bob"), false)
    s = voteAll(nominate(s, "cleo"), false)
    expect(s.tracker).toBe(2)
    // bob, the second candidate's left... cleo is President now and names eva
    s = presidentDiscards(elect(withDeck(s, ["liberal", "liberal", "liberal"]), "eva"), "liberal")
    s = play(play(s, { type: "veto", playerId: "eva" }), { type: "answerVeto", playerId: "cleo", agree: true })
    expect(s.tracker).toBe(0)
    expect(s.liberal.length + s.fascist.length).toBe(6)
    expect(s.lastElected).toBeNull()
  })
})
