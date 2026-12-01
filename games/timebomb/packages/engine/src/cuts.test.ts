import { viewLog } from "@pbgo/engine-kit"
import { deepFreeze } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import type { WireKey } from "./catalogue"
import { GAME } from "./game"
import { cutAt, cutKind, cutKinds, cutStep, holder, kinds, layout, problems, refusal, rowKinds, teams, viewOf, waiting } from "./test-utils"
import type { Action, State } from "./types"

// A turn (rulebook, pp. 10-11): the player who holds the wire cutters puts them in front of a face-down wire of another player and cuts it; the wire is revealed and placed face up in the middle of the
// table; a safe wire does nothing, a defusing wire is set apart and the last one in play wins the game for the Sherlock team, the bomb wins it for the Moriarty team; then the player whose wire was cut
// takes the wire cutters and cuts next.

/** Five players, ana holding the wire cutters: the rows the tests name, the others filled with what the table has left, safe wires first. */
const table = (rows: Record<string, (WireKey | null)[]> = {}): State => layout({ players: 5, rows })

const cut = (state: State, by: string, fields: Record<string, unknown>) => step(state, { type: "cut", playerId: by, ...fields } as Action)

/**
 * Five players in the fourth round, after three rounds whose cuts went round the table (each from the next player clockwise), then three cuts of this round: bob, cleo, then bob again. Bob has no wire left
 * and holds the wire cutters. The cuts take the safe wires, so the defusing wires and the bomb lie face down in the rows.
 */
function bobEmptied(): State {
  const round = ["bob", "cleo", "dan", "eva", "ana"].map((from) => ({ from, kind: "safe" as const }))
  return layout({ players: 5, cuts: [...round, ...round, ...round, ...["bob", "cleo", "bob"].map((from) => ({ from, kind: "safe" as const }))] })
}

describe("cutting a wire (p. 10)", () => {
  it("turns the wire face up in the middle of the table, empties its place, and the log says who cut whose wire, where, and what it was", () => {
    const state = table({ bob: ["defusing", "safe", "safe", "safe", "safe"] })
    const stepped = cutStep(state, "bob", 1)
    const after = stepped.state
    expect(rowKinds(after, "bob")).toEqual(["defusing", null, "safe", "safe", "safe"])
    expect(after.cuts).toEqual([{ seat: 1, wire: state.wires[1]![1] }])
    expect(cutKinds(after)).toEqual(["safe"])
    expect(stepped.events.map(({ event }) => event)).toEqual([{ kind: "cut", by: "ana", from: "bob", position: 1, wire: { id: state.wires[1]![1], type: "safe" } }])
    // public: every viewer reads it in full
    for (const viewer of [...after.seats, null]) expect(viewLog(stepped.events, viewer)).toEqual([stepped.events[0]!.event])
    expect(problems(after)).toEqual([])
  })

  it("hands the wire cutters to the player whose wire was cut: the next cut is theirs (p. 11)", () => {
    const after = cutAt(table(), "cleo", 0)
    expect(holder(after)).toBe("cleo")
    expect(waiting(after)).toEqual(["cleo"])
    expect(viewOf(after, null).holder).toBe("cleo")
  })

  it("lets the holder cut any other player's wire, the player who has just cut one of theirs included", () => {
    const first = cutAt(table(), "bob", 0)
    // bob holds the wire cutters now, and cuts a wire of ana, who cut his
    const second = cutAt(first, "ana", 2)
    expect(holder(second)).toBe("ana")
    expect(rowKinds(second, "ana")[2]).toBeNull()
    expect(problems(second)).toEqual([])
  })

  it("never lets a player cut one of their own wires", () => {
    expect(refusal(() => cut(table(), "ana", { target: "ana", position: 0 }))).toBe("INVALID_TARGET")
  })

  it("never lets anybody choose a player with no face-down wire left, who still cuts when the wire cutters come to them (pp. 10-11)", () => {
    const state = bobEmptied()
    expect(problems(state)).toEqual([])
    expect(rowKinds(state, "bob")).toEqual([null, null])
    expect(holder(state)).toBe("bob")
    // bob cuts all the same
    const after = cutAt(state, "dan", 1)
    expect(holder(after)).toBe("dan")
    // and nobody can choose him: the view says so, and the cut is refused
    expect(viewOf(after, null).phase).toEqual({ kind: "cut", targets: ["ana", "cleo", "eva"] })
    expect(refusal(() => cut(after, "dan", { target: "bob", position: 0 }))).toBe("INVALID_TARGET")
  })

  it("lets only the holder of the wire cutters cut: anybody else, a stranger included, is refused", () => {
    const state = table()
    expect(refusal(() => cut(state, "bob", { target: "cleo", position: 0 }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => cut(state, "zed", { target: "cleo", position: 0 }))).toBe("NOT_YOUR_TURN")
  })

  it("refuses what is not a cut", () => {
    const state = table()
    for (const action of [null, 3, "cut", {}, { type: "cut" }, { type: "pass", playerId: "ana" }, { type: "cut", playerId: 7, target: "bob", position: 0 }]) {
      expect(refusal(() => step(state, action as unknown as Action)), JSON.stringify(action)).toBe("INVALID_ACTION")
    }
  })

  it("refuses a player who is missing or not at the table, and a place that holds no face-down wire", () => {
    const state = cutAt(table(), "bob", 0)
    // bob holds the wire cutters: the place 0 of ana's row is face down, the place 0 of bob's own is not his to cut
    for (const target of [undefined, null, 3, "zed", ""]) expect(refusal(() => cut(state, "bob", { target, position: 0 })), String(target)).toBe("INVALID_TARGET")
    const emptied = cutAt(state, "ana", 0)
    // ana holds them: bob's place 0 was cut, and a row of five has no place 5
    for (const position of [0, 5, -1, 1.5, "1", null, undefined]) expect(refusal(() => cut(emptied, "ana", { target: "bob", position })), String(position)).toBe("INVALID_CHOICE")
    expect(cut(emptied, "ana", { target: "bob", position: 1 }).state.cuts).toHaveLength(3)
  })

  it("leaves the state as it was when it refuses, and never writes to the state it is given", () => {
    const state = deepFreeze(table())
    const before = structuredClone(state)
    expect(refusal(() => cut(state, "ana", { target: "ana", position: 0 }))).toBe("INVALID_TARGET")
    expect(() => cutAt(state, "bob", 0)).not.toThrow()
    expect(state).toEqual(before)
  })
})

describe("what a wire does (pp. 6, 10-11)", () => {
  it("does nothing when it is a safe wire: the game goes on", () => {
    const after = cutKind(table({ bob: ["safe", "safe", "safe", "safe", "safe"] }), "bob", "safe")
    expect(GAME.isOver(after)).toBe(false)
    expect(viewOf(after, null).defused).toBe(0)
  })

  it("sets a defusing wire apart with those found so far, and the game goes on while one is left to find", () => {
    const after = cutKind(table({ bob: ["defusing", "safe", "safe", "safe", "safe"] }), "bob", "defusing")
    expect(GAME.isOver(after)).toBe(false)
    expect(viewOf(after, null).defused).toBe(1)
    expect(viewOf(after, null).cuts.map((one) => one.wire.type)).toEqual(["defusing"])
  })

  it("wins the game for the Sherlock team at once when the last defusing wire in play is found (p. 10)", () => {
    // five players, five defusing wires: four were found, bob's is the last
    const found = ["bob", "cleo", "dan", "eva"].map((from) => ({ from, kind: "defusing" as const }))
    const state = layout({ players: 5, roles: { ana: "sherlock", bob: "moriarty", cleo: "sherlock", dan: "sherlock", eva: "moriarty" }, cuts: found, rows: { bob: [null, "defusing", "safe", "safe", "safe"] } })
    // the fourth cut was eva's wire: eva cuts
    expect(holder(state)).toBe("eva")
    const stepped = cutStep(state, "bob", 1)
    expect(GAME.isOver(stepped.state)).toBe(true)
    expect(waiting(stepped.state)).toEqual([])
    expect(viewOf(stepped.state, null).phase).toEqual({ kind: "over", winner: "sherlock", how: "defused" })
    expect(viewOf(stepped.state, null).results!.winners).toEqual(["ana", "cleo", "dan"])
    expect(kinds(stepped)).toEqual(["cut", "reveal", "over"])
    expect(stepped.events.at(-1)!.event).toEqual({ kind: "over", winner: "sherlock", how: "defused", winners: ["ana", "cleo", "dan"] })
    // eva is on the Moriarty team and made the cut that won the game for the other team: it is the team that wins (p. 12)
    expect(teams(stepped.state)[4]).toBe("moriarty")
  })

  it("wins the game for the Moriarty team at once when the bomb is cut, even the very first wire of the game (p. 11)", () => {
    const state = table({ bob: ["bomb", "safe", "safe", "safe", "safe"] })
    const stepped = cutStep(state, "bob", 0)
    expect(GAME.isOver(stepped.state)).toBe(true)
    expect(viewOf(stepped.state, null).phase).toEqual({ kind: "over", winner: "moriarty", how: "exploded" })
    expect(viewOf(stepped.state, null).results!.winners).toEqual(["dan", "eva"])
    expect(kinds(stepped)).toEqual(["cut", "reveal", "over"])
  })

  it("lets nothing more be played once the game is over", () => {
    const over = cutKind(table({ bob: ["bomb", "safe", "safe", "safe", "safe"] }), "bob", "bomb")
    for (const by of ["bob", "ana", "zed"]) expect(refusal(() => cut(over, by, { target: "cleo", position: 0 })), by).toBe("GAME_OVER")
  })
})
