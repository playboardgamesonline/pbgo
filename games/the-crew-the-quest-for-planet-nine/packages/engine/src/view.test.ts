import { describe, expect, it } from "vitest"
import type { CardKey } from "./catalogue"
import { JARVIS } from "./machine"
import { GAME } from "./game"
import { card, idAt, newState, playOne, playTrick, rigged, seedOf, viewOf } from "./test-utils"
import type { PlayerView, State } from "./types"

/** Every id a view shows as a card face, wherever it is. */
function shownIds(view: unknown): number[] {
  const found: number[] = []
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) node.forEach(walk)
    else if (typeof node === "object" && node !== null) {
      const record = node as Record<string, unknown>
      if (typeof record.id === "number" && typeof record.type === "string") found.push(record.id)
      Object.values(record).forEach(walk)
    }
  }
  walk(view)
  return found
}

/** The ids a seat must never see: the other hands, and JARVIS's face-down cards. */
function secretsOf(s: State, seat: number): number[] {
  const others = s.hands.flatMap((hand, at) => (at === seat ? [] : hand))
  const down = s.jarvis ? s.jarvis.down.filter((one): one is number => one !== null) : []
  return [...others, ...down]
}

/** What every viewer sees alike: the view without `me`. */
const publicPart = (view: PlayerView) => ({ ...view, me: null })

describe("who sees what", () => {
  it("shows a player their own hand, in the order it came, and no card of another hand nor of JARVIS's face-down row, at every step", () => {
    // Mission 3 at every table, then the commander's decision and distribution, mission 12's draws and mission 46's announcement
    for (const [n, mission] of [
      [2, 3],
      [3, 3],
      [4, 3],
      [5, 3],
      [2, 20],
      [5, 24],
      [3, 12],
      [4, 46],
    ] as const) {
      let s = newState(n, seedOf(n), mission)
      for (let move = 0; move < 150 && !GAME.isOver(s); move++) {
        s.seats.forEach((playerId, seat) => {
          const view = viewOf(s, playerId)
          expect(view.me!.hand.map((face) => face.id)).toEqual(s.hands[seat])
          const shown = shownIds(view)
          for (const secret of secretsOf(s, seat)) expect(shown, `${playerId} sees ${secret}`).not.toContain(secret)
          for (const id of view.me!.playable) expect([...s.hands[seat]!, ...(s.jarvis?.up ?? [])]).toContain(id)
        })
        for (const secret of secretsOf(s, -1)) expect(shownIds(viewOf(s, null))).not.toContain(secret)
        s = playOne(s)
      }
    }
  })

  it("gives every viewer the same public part, a spectator and a player who is not at the table included", () => {
    const s = newState(4, seedOf(2), 9)
    const views = [...s.seats, null, "zed"].map((viewer) => viewOf(s, viewer))
    for (const view of views) expect(publicPart(view)).toEqual(publicPart(views[0]!))
    expect(viewOf(s, null).me).toBeNull()
    expect(viewOf(s, "zed").me).toBeNull()
  })

  it("counts the cards each member holds, JARVIS's rows included, and shows JARVIS's face-up cards to everybody", () => {
    const s = newState(2, seedOf(1))
    const view = viewOf(s, null)
    expect(view.members.map((member) => member.cards)).toEqual([13, 13, 14])
    expect(view.members[JARVIS]!.rows!.up.map((face) => face!.id)).toEqual(s.jarvis!.up)
    expect(view.members[JARVIS]!.rows!.down).toEqual([true, true, true, true, true, true, true])
  })

  it("shows the task cards face up with their token and their owner, and which are done", () => {
    const s = rigged(4, {
      hands: [["pink-5", "rocket-4"], ["pink-9", "blue-9"], ["green-3", "yellow-7"], ["pink-1", "yellow-9"]],
      tasks: [
        { card: "pink-9", owner: 1, token: "number-1" },
        { card: "blue-9", owner: 1 },
      ],
    })
    expect(viewOf(s, null).tasks).toEqual([
      { card: "pink-9", token: "number-1", owner: 1, done: false },
      { card: "blue-9", token: null, owner: 1, done: false },
    ])
    const t = playTrick(s, ["pink-5", "pink-9", "yellow-7", "pink-1"])
    expect(viewOf(t, null).tasks.map((task) => task.done)).toEqual([true, false])
  })

  it("shows the trick going on and the last trick won with its winner, nothing before the first", () => {
    const s = rigged(4, {
      hands: [["pink-5", "rocket-4"], ["pink-9", "blue-9"], ["green-3", "yellow-7"], ["pink-1", "yellow-9"]],
      tasks: [{ card: "yellow-1", owner: 2 }],
    })
    expect(viewOf(s, null).lastTrick).toBeNull()
    const t = playTrick(s, ["pink-5", "pink-9", "yellow-7", "pink-1", "blue-9"])
    const view = viewOf(t, null)
    expect(view.lastTrick).toEqual({ plays: (["pink-5", "pink-9", "yellow-7", "pink-1"] as CardKey[]).map((key, member) => ({ member, card: { id: card(t, key), type: key } })), winner: 1 })
    expect(view.trick).toEqual([{ member: 1, card: { id: card(t, "blue-9"), type: "blue-9" } }])
    expect(view.phase).toEqual({ kind: "play", trick: 2, member: 2, led: "blue" })
  })

  it("gives the score so far, the same for every seat, in seat order", () => {
    const s = newState(3, seedOf(0))
    expect(viewOf(s, null).standings).toEqual(s.seats.map((playerId) => ({ playerId, score: 1 })))
  })

  it("names the commander, the mission, the attempt and the tricks of an attempt", () => {
    const s = newState(5, seedOf(4), 31)
    expect(viewOf(s, idAt(s, 0))).toMatchObject({ mission: 31, attempt: 1, distress: false, side: null, commander: s.commander, tricksPerAttempt: 8, order: [0, 1, 2, 3, 4] })
  })
})
