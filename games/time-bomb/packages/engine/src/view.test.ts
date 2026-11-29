import { viewLog } from "@pbgo/engine-kit"
import { reorderKeys } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { rolesAt, wiresAt } from "./catalogue"
import { GAME } from "./game"
import { counted, cutAt, cutStep, holder, kindOf, layout, newState, playRandomly, players, seatIn, seedOf, teamOfId, viewOf } from "./test-utils"
import type { PlayerView, State, TimeBombEvent } from "./types"

// Who sees what (rulebook, pp. 8-11, and the readings validated for pp. 9 and 12): a player sees their own role and nobody else's, nobody sees the role card set aside, and nobody, the owner included,
// sees which face-down wire is which; the owner keeps in view what they were dealt this round and what of it is still face down. The cuts, the wire cutters, the round and the counts of the table are
// public. Everything is shown once the game is over.

/** Every number a view holds, wherever it is: an id is a number, and a hidden one must be in none of them. */
function numbersIn(value: unknown): number[] {
  const found: number[] = []
  const walk = (item: unknown) => {
    if (typeof item === "number") found.push(item)
    else if (Array.isArray(item)) item.forEach(walk)
    else if (item !== null && typeof item === "object") Object.values(item).forEach(walk)
  }
  walk(value)
  return found
}

const viewers = (state: State): (string | null)[] => [...state.seats, "stranger", null]

/** What a viewer must not be shown, written from the rules: every face-down wire, every role but their own, the card set aside, and the cards the table does not use; at the end, only the box. */
function hiddenFrom(state: State, viewer: string | null): number[] {
  const faceDown = state.wires.flat().filter((id): id is number => id !== null)
  const aside = state.aside === null ? [] : [state.aside]
  const used = new Set<number>([...state.roles, ...aside, ...faceDown, ...state.cuts.map((cut) => cut.wire)])
  const box = [...state.roleIds, ...state.wireIds].filter((id) => !used.has(id))
  if (GAME.isOver(state)) return box
  return [...box, ...faceDown, ...state.roles.filter((_, seat) => state.seats[seat] !== viewer), ...aside]
}

/** The view without what only its viewer reads: the rest is the same for everybody. */
const publicPart = (view: PlayerView) => ({ ...view, me: null })

describe("what a viewer is shown", () => {
  it("never the id of a face-down wire, of another player's role or of the card set aside, whoever looks (a stranger and a spectator included), nor a card the table does not use", () => {
    for (const seed of [1, 2, 3]) {
      for (const n of [4, 5, 7, 8]) {
        for (const state of playRandomly(newState(n, seedOf(seed)), seed)) {
          for (const viewer of viewers(state)) {
            const mentioned = new Set(numbersIn(viewOf(state, viewer)))
            for (const id of hiddenFrom(state, viewer)) expect(mentioned.has(id), `${n} players, ${String(viewer)} sees ${id}`).toBe(false)
          }
        }
      }
    }
  })

  it("is the same for every viewer but for what the viewer holds: the rows, the cuts, the wire cutters, the round and the counts are public", () => {
    for (const state of playRandomly(newState(6, seedOf(4)), 4).filter((_, i) => i % 3 === 0)) {
      const seen = viewers(state).map((viewer) => publicPart(viewOf(state, viewer)))
      for (const view of seen) expect(view).toEqual(seen[0])
    }
  })

  it("shows a player their own role card, and gives a spectator or a stranger nothing of their own (p. 8)", () => {
    const state = newState(5, seedOf(5))
    state.seats.forEach((player, seat) => {
      const me = viewOf(state, player).me!
      expect(me.id).toBe(player)
      expect(me.role).toEqual({ id: state.roles[seat], team: teamOfId(state, state.roles[seat]!), face: expect.any(Number) })
    })
    expect(viewOf(state, null).me).toBeNull()
    expect(viewOf(state, "stranger").me).toBeNull()
  })

  it("never shows another player's role or the card set aside while the game goes on: every role card lies face down", () => {
    const state = newState(7, seedOf(6))
    for (const viewer of viewers(state)) {
      const view = viewOf(state, viewer)
      expect(view.players.every((player) => player.role === null), String(viewer)).toBe(true)
      expect(view.aside, String(viewer)).toEqual({ role: null })
    }
    expect(viewOf(newState(6, seedOf(6)), null).aside).toBeNull()
  })

  it("shows the places of every row, which still hold a wire and which were cut, and never what lies in them, to their owner neither (p. 9)", () => {
    const state = cutAt(layout({ players: 5, rows: { bob: ["bomb", "defusing", "safe", "safe", "safe"] } }), "bob", 2)
    for (const viewer of viewers(state)) {
      const bob = viewOf(state, viewer).players[1]!
      expect(bob.wires, String(viewer)).toEqual([
        { cut: false, wire: null },
        { cut: false, wire: null },
        { cut: true, wire: null },
        { cut: false, wire: null },
        { cut: false, wire: null },
      ])
    }
  })

  it("keeps in view what a player was dealt this round, and what of it still lies face down, by kind, and nobody else's (the reading validated for p. 9)", () => {
    const state = cutAt(layout({ players: 5, rows: { bob: ["bomb", "defusing", "safe", "safe", "safe"] } }), "bob", 1)
    const me = viewOf(state, "bob").me!
    expect(me.dealt).toEqual({ safe: 3, defusing: 1, bomb: 1 })
    expect(me.left).toEqual({ safe: 3, defusing: 0, bomb: 1 })
    // the others' views say nothing of it: bob's counts are in his view only
    for (const viewer of ["ana", "cleo", "stranger", null]) expect(JSON.stringify(publicPart(viewOf(state, viewer)))).toEqual(JSON.stringify(publicPart(viewOf(state, "bob"))))
    expect(viewOf(state, "ana").me!.dealt).toEqual(counted(state, state.wires[0] as number[]))
  })

  it("shows the wires cut, face up, with the round, who cut them and whose they were, the defusing wires found, the wire cutters and the count of the round (pp. 10-11)", () => {
    const state = cutAt(cutAt(layout({ players: 4, rows: { bob: ["defusing", "safe", "safe", "safe", "safe"] } }), "bob", 0), "ana", 1)
    const view = viewOf(state, null)
    expect(view.cuts).toEqual([
      { round: 1, by: "ana", from: "bob", wire: { id: state.cuts[0]!.wire, type: "defusing" } },
      { round: 1, by: "bob", from: "ana", wire: { id: state.cuts[1]!.wire, type: kindOf(state, state.cuts[1]!.wire) } },
    ])
    expect(view.defused).toBe(1)
    expect(view.holder).toBe("ana")
    expect([view.round, view.cutThisRound]).toEqual([1, 2])
    expect(view.phase).toEqual({ kind: "cut", targets: ["bob", "cleo", "dan"] })
  })

  it("shows the counts of the table, known to everybody: the role cards of each team and the one set aside (p. 8), the wire cards of each kind (p. 9)", () => {
    for (let n = 4; n <= 8; n++) {
      const view = viewOf(newState(n, seedOf(n)), null)
      expect(view.roleCards, `${n} players`).toEqual({ ...rolesAt(n) })
      expect(view.inPlay, `${n} players`).toEqual({ ...wiresAt(n) })
      expect(view.aside === null, `${n} players`).toBe(n !== 4 && n !== 7)
    }
  })

  it("is the same once jsonb has reordered the keys of the state", () => {
    for (const state of playRandomly(newState(8, seedOf(7)), 7).filter((_, i) => i % 4 === 0)) {
      for (const viewer of viewers(state)) expect(viewOf(reorderKeys(state), viewer)).toEqual(viewOf(state, viewer))
    }
  })
})

describe("the log, as each viewer reads it", () => {
  it("tells every cut to everybody in full, and every role and every deal to its player only", () => {
    const opened = GAME.setupStep!({ players: players(4), options: {}, seed: seedOf(8) })
    let state = opened.state
    const events = [...opened.events]
    for (let i = 0; i < 6; i++) {
      const target = state.seats.find((id) => id !== holder(state) && state.wires[seatIn(state, id)]!.some((wire) => wire !== null))!
      const stepped = cutStep(state, target, state.wires[seatIn(state, target)]!.findIndex((wire) => wire !== null))
      events.push(...stepped.events)
      state = stepped.state
    }
    const cuts = (read: TimeBombEvent[]) => read.filter((event) => event.kind === "cut")
    for (const viewer of [...state.seats, null]) {
      const read = viewLog(events, viewer)
      expect(cuts(read), String(viewer)).toEqual(cuts(events.map(({ event }) => event)))
      for (const event of read) {
        if (event.kind === "role") expect("role" in event, `${String(viewer)} reads ${event.player}'s role`).toBe(event.player === viewer)
        if (event.kind === "look") expect("dealt" in event, `${String(viewer)} reads ${event.player}'s deal`).toBe(event.player === viewer)
      }
    }
  })

  it("never names a hidden card to a viewer who may not see it, as of the state the move leaves", () => {
    for (const n of [4, 6, 8]) {
      const opened = GAME.setupStep!({ players: players(n), options: {}, seed: seedOf(9) })
      let state = opened.state
      let entries = opened.events
      for (let i = 0; i < 40; i++) {
        for (const viewer of [...state.seats, null]) {
          const mentioned = new Set(numbersIn(viewLog(entries, viewer)))
          for (const id of hiddenFrom(state, viewer)) expect(mentioned.has(id), `${n} players, ${String(viewer)} reads ${id}`).toBe(false)
        }
        if (GAME.isOver(state)) break
        const stepped = GAME.autoPlayStep!(state, holder(state))
        state = stepped.state
        entries = stepped.events
      }
    }
  })
})
