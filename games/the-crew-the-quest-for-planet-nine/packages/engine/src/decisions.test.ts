import { viewLog } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { JARVIS } from "./machine"
import { scoreOf } from "./results"
import { act, card, handOf, idAt, newState, playUntil, refusal, rigged, said, seedOf, viewOf, waiting } from "./test-utils"
import type { Action, State } from "./types"

/** Plays `action` for the player in `seat`. */
const by = (s: State, seat: number, action: Record<string, unknown>): State => act(s, { ...action, playerId: idAt(s, seat) } as Action)

/** Every player the step waits for accepts, or says nothing, in turn. */
function everyone(s: State, type: "accept" | "skip"): State {
  let t = s
  while (waiting(t).length > 0 && t.phase === s.phase) t = act(t, { type, playerId: waiting(t)[0]! })
  return t
}

/** A real game of mission `mission` at `n` players, played by plain moves to the step `phase`. */
const at = (n: number, mission: number, phase: State["phase"], seed = seedOf(1)): State => playUntil(newState(n, seed, mission), (s) => s.phase === phase)

/** The distress decision of the second attempt of mission 10 at four players, at the first seed whose first attempt plain moves lose, played from `from` when given. */
function secondAttempt(from?: (s: State) => State): State {
  for (let i = 0; i < 20; i++) {
    const start = at(4, 10, "distress", seedOf(i))
    const s = playUntil(from ? from(start) : start, (state) => state.attempt === 2 && state.phase === "distress", 10_000)
    if (s.attempt === 2) return s
  }
  throw new Error("No first attempt lost")
}

describe("a joint decision (open point \"how a joint decision is taken\")", () => {
  it("waits for every player while nothing is proposed, and nothing is decided once every one of them has passed (reading 6)", () => {
    const s = at(4, 1, "distress")
    expect(waiting(s)).toEqual(s.seats)
    expect(viewOf(s, null).phase).toEqual({ kind: "decide", about: "distress", proposal: null, accepted: [], passed: [] })
    const t = by(s, 2, { type: "skip" })
    expect(viewOf(t, null).phase).toMatchObject({ passed: [idAt(s, 2)] })
    expect(refusal(() => by(t, 2, { type: "skip" }))).toBe("NOT_YOUR_TURN")
    const { state, events } = said(by(by(t, 0, { type: "skip" }), 1, { type: "skip" }), { type: "skip", playerId: idAt(s, 3) })
    expect(events.map(({ event }) => event)).toEqual([{ kind: "passed", about: "distress" }])
    expect([state.phase, state.distress, state.side]).toEqual(["tricks", false, null])
  })

  it("waits, once a choice is proposed, for every other player to accept it, and makes it with the last one", () => {
    const s = by(at(4, 1, "distress"), 1, { type: "propose", side: "left" })
    expect(waiting(s)).toEqual([idAt(s, 0), idAt(s, 2), idAt(s, 3)])
    expect(viewOf(s, null).phase).toEqual({ kind: "decide", about: "distress", proposal: { by: idAt(s, 1), choice: { side: "left" } }, accepted: [], passed: [] })
    const t = by(by(s, 3, { type: "accept" }), 0, { type: "accept" })
    expect(viewOf(t, null).phase).toMatchObject({ accepted: [idAt(s, 0), idAt(s, 3)] })
    const { state, events } = said(t, { type: "accept", playerId: idAt(s, 2) })
    expect(events.map(({ event }) => event)).toEqual([
      { kind: "accepted", about: "distress", by: 2 },
      { kind: "decided", about: "distress", choice: { side: "left" } },
      { kind: "distress", side: "left", sent: true },
    ])
    expect([state.phase, state.distress, state.side]).toEqual(["give", true, "left"])
  })

  it("drops a proposal that a player refuses: every player may propose again", () => {
    const s = by(by(at(4, 1, "distress"), 0, { type: "skip" }), 1, { type: "propose", side: "right" })
    const { state, events } = said(by(s, 2, { type: "accept" }), { type: "refuse", playerId: idAt(s, 3) })
    expect(events.map(({ event }) => event)).toEqual([{ kind: "refused", about: "distress", by: 3 }])
    expect([state.proposal, state.accepted, state.passed]).toEqual([null, [], []])
    expect(waiting(state)).toEqual(state.seats)
  })

  it("refuses a second proposal or a pass while one is on the table, an answer from its author or from a player who answered, and an answer to nothing", () => {
    const s = by(at(4, 1, "distress"), 1, { type: "propose", side: "left" })
    expect(refusal(() => by(s, 2, { type: "propose", side: "right" }))).toBe("INVALID_PHASE")
    expect(refusal(() => by(s, 2, { type: "skip" }))).toBe("INVALID_PHASE")
    expect(refusal(() => by(s, 1, { type: "accept" }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => by(s, 1, { type: "refuse" }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => by(by(s, 2, { type: "accept" }), 2, { type: "accept" }))).toBe("NOT_YOUR_TURN")
    const none = at(4, 1, "distress")
    expect(refusal(() => by(none, 0, { type: "accept" }))).toBe("INVALID_PHASE")
    expect(refusal(() => by(none, 0, { type: "refuse" }))).toBe("INVALID_PHASE")
    expect(refusal(() => by(none, 0, { type: "propose", side: "up" }))).toBe("INVALID_CHOICE")
    expect(refusal(() => by(none, 0, { type: "propose" }))).toBe("INVALID_CHOICE")
    expect(refusal(() => by(at(4, 1, "take"), 0, { type: "propose", side: "left" }))).toBe("INVALID_PHASE")
  })

  it("is taken by the two players at two players: JARVIS is never asked", () => {
    const s = at(2, 1, "distress")
    expect(waiting(s)).toEqual(s.seats)
    expect(everyone(by(s, 0, { type: "propose", side: "right" }), "accept").phase).toBe("give")
  })
})

describe("the distress signal (pp. 12–13)", () => {
  /** The signal sent to `side` at four players, by seat 0, everybody agreeing. */
  const sent = (side: "left" | "right", s = at(4, 1, "distress")) => everyone(by(s, 0, { type: "propose", side }), "accept")

  it("makes every player give a card at once: the view says who has given, never what, and the card stays in the hand until all have", () => {
    const s = sent("left")
    expect(waiting(s)).toEqual(s.seats)
    expect(viewOf(s, null).phase).toEqual({ kind: "give", side: "left", given: [] })
    const card0 = s.hands[0]!.find((id) => !handOf(s, 0)[s.hands[0]!.indexOf(id)]!.startsWith("rocket"))!
    const t = by(s, 0, { type: "give", card: card0 })
    expect(viewOf(t, null).phase).toEqual({ kind: "give", side: "left", given: [idAt(s, 0)] })
    expect(viewOf(t, idAt(s, 0)).me!.gift).toBe(card0)
    expect(viewOf(t, idAt(s, 1)).me!.gift).toBeNull()
    expect(t.hands[0]).toContain(card0)
    expect(waiting(t)).toEqual([idAt(s, 1), idAt(s, 2), idAt(s, 3)])
    expect(refusal(() => by(t, 0, { type: "give", card: t.hands[0]!.find((id) => id !== card0)! }))).toBe("NOT_YOUR_TURN")
  })

  it("refuses a rocket (ROCKET_NOT_PASSED) and a card of another hand (UNKNOWN_CARD)", () => {
    const s = rigged(4, {
      hands: [["pink-5", "rocket-4"], ["pink-9", "rocket-1"], ["green-3", "yellow-7"], ["pink-1", "yellow-9"]],
      tasks: [{ card: "yellow-1", owner: 3 }],
      phase: "give",
    })
    const t = { ...s, side: "left" as const, gifts: Object.fromEntries(s.seats.map((id) => [id, null])) }
    expect(refusal(() => by(t, 0, { type: "give", card: card(t, "rocket-4") }))).toBe("ROCKET_NOT_PASSED")
    expect(refusal(() => by(t, 0, { type: "give", card: card(t, "pink-9") }))).toBe("UNKNOWN_CARD")
  })

  it("sends each card to the next player clockwise on the left, the previous one on the right, all at once: a card just received is never passed on (open point \"passing a card\")", () => {
    for (const side of ["left", "right"] as const) {
      const s = sent(side)
      const given = s.hands.map((hand, seat) => hand.find((id) => !handOf(s, seat)[hand.indexOf(id)]!.startsWith("rocket"))!)
      let t = s
      for (let seat = 0; seat < 4; seat++) t = by(t, seat, { type: "give", card: given[seat]! })
      for (let seat = 0; seat < 4; seat++) {
        const to = side === "left" ? (seat + 1) % 4 : (seat + 3) % 4
        expect(t.hands[seat]).not.toContain(given[seat])
        expect(t.hands[to]).toContain(given[seat])
        expect(t.hands[seat]).toHaveLength(s.hands[seat]!.length)
      }
      expect(t.phase).toBe("tricks")
      expect(t.commander).toBe(s.commander)
    }
  })

  it("lets only the giver and the receiver read the card in the log", () => {
    const s = sent("left")
    let t = s
    for (let seat = 0; seat < 3; seat++) t = by(t, seat, { type: "give", card: t.hands[seat]!.find((id) => !handOf(t, seat)[t.hands[seat]!.indexOf(id)]!.startsWith("rocket"))! })
    const last = t.hands[3]!.find((id) => !handOf(t, 3)[t.hands[3]!.indexOf(id)]!.startsWith("rocket"))!
    const { events } = said(t, { type: "give", playerId: idAt(t, 3), card: last })
    const fromThree = (viewer: string | null) => viewLog(events, viewer).find((event) => event.kind === "give" && event.from === 3)
    expect(fromThree(idAt(t, 3))).toEqual({ kind: "give", from: 3, to: 0, card: { id: last, type: handOf(t, 3)[t.hands[3]!.indexOf(last)] } })
    expect(fromThree(idAt(t, 0))).toMatchObject({ card: { id: last } })
    expect(fromThree(idAt(t, 1))).toEqual({ kind: "give", from: 3, to: 0 })
    expect(fromThree(null)).toEqual({ kind: "give", from: 3, to: 0 })
  })

  it("has the two players pass to each other at two players, JARVIS giving nothing", () => {
    const s = everyone(by(at(2, 1, "distress"), 1, { type: "propose", side: "left" }), "accept")
    expect(waiting(s)).toEqual(s.seats)
    const given = [0, 1].map((seat) => s.hands[seat]!.find((id) => !handOf(s, seat)[s.hands[seat]!.indexOf(id)]!.startsWith("rocket"))!)
    const t = by(by(s, 0, { type: "give", card: given[0]! }), 1, { type: "give", card: given[1]! })
    expect(t.hands[1]).toContain(given[0])
    expect(t.hands[0]).toContain(given[1])
    expect(t.jarvis).toEqual(s.jarvis)
  })

  it("stays active for the rest of the mission: the score counts one more, and every later attempt may pass again, to either side, or not (open points \"after the first attempt\", \"passing a card\")", () => {
    expect(scoreOf(playUntil(sent("left"), (state) => state.phase === "tricks"))).toBe(2)
    const again = secondAttempt((start) => sent("left", start))
    expect([again.distress, again.side]).toEqual([true, null])
    expect(viewOf(again, null).standings[0]!.score).toBe(3)
    const { events } = said(by(by(by(again, 0, { type: "propose", side: "right" }), 1, { type: "accept" }), 2, { type: "accept" }), { type: "accept", playerId: idAt(again, 3) })
    expect(events.at(-1)!.event).toEqual({ kind: "distress", side: "right", sent: false })
    expect(everyone(again, "skip").phase).toBe("tricks")
  })

  it("may first be sent at a later attempt", () => {
    const s = secondAttempt()
    expect(s.distress).toBe(false)
    expect(sent("left", s).distress).toBe(true)
  })
})

describe("handing a task over at five players (pp. 18–19)", () => {
  it("comes after the tasks in a gold mission with task cards, at five players only", () => {
    expect(at(5, 25, "handover").phase).toBe("handover")
    expect(playUntil(newState(4, seedOf(1), 25), (s) => s.phase !== "take").phase).toBe("distress")
    expect(playUntil(newState(5, seedOf(1), 10), (s) => s.phase !== "take").phase).toBe("distress")
  })

  it("moves one task, with its token, from its owner to the member the crew agreed on", () => {
    const s = at(5, 25, "handover")
    const from = s.tasks[0]!.owner!
    const to = (from + 2) % 5
    const state = everyone(by(s, 3, { type: "propose", task: 0, to }), "accept")
    expect(state.tasks[0]).toEqual({ ...s.tasks[0], owner: to })
    expect(state.tasks.slice(1)).toEqual(s.tasks.slice(1))
    expect(state.phase).toBe("distress")
  })

  it("says the handover in the log", () => {
    const start = at(5, 25, "handover")
    const from = start.tasks[1]!.owner!
    const to = (from + 1) % 5
    let t = by(start, 0, { type: "propose", task: 1, to })
    while (waiting(t).length > 1) t = act(t, { type: "accept", playerId: waiting(t)[0]! })
    const { events } = said(t, { type: "accept", playerId: waiting(t)[0]! })
    expect(events.map(({ event }) => event.kind)).toEqual(["accepted", "decided", "handover"])
    expect(events.at(-1)!.event).toEqual({ kind: "handover", task: 1, from, to })
  })

  it("refuses a task to its own owner (INVALID_TARGET), a task or a member that is not one (INVALID_CHOICE)", () => {
    const s = at(5, 25, "handover")
    expect(refusal(() => by(s, 0, { type: "propose", task: 0, to: s.tasks[0]!.owner! }))).toBe("INVALID_TARGET")
    expect(refusal(() => by(s, 0, { type: "propose", task: 9, to: 1 }))).toBe("INVALID_CHOICE")
    expect(refusal(() => by(s, 0, { type: "propose", task: 0, to: 7 }))).toBe("INVALID_CHOICE")
    expect(refusal(() => by(s, 0, { type: "propose", task: "0", to: 1 }))).toBe("INVALID_ACTION")
  })

  it("may be passed: the tasks stay as they are", () => {
    const s = at(5, 25, "handover")
    const t = everyone(s, "skip")
    expect(t.tasks).toEqual(s.tasks)
    expect(t.phase).toBe("distress")
  })
})

describe("mission 50's roles", () => {
  it("are decided by the crew before the first trick, and cannot be passed (reading 7)", () => {
    const s = at(4, 50, "roles")
    expect(viewOf(s, null).phase).toEqual({ kind: "decide", about: "roles", proposal: null, accepted: [], passed: [] })
    expect(refusal(() => by(s, 0, { type: "skip" }))).toBe("INVALID_PHASE")
    const t = everyone(by(s, 2, { type: "propose", first: 3, last: 1 }), "accept")
    expect(t.named).toEqual([3, 1])
    expect(t.phase).toBe("tricks")
  })

  it("go to two different members of the crew (INVALID_TARGET, INVALID_CHOICE), JARVIS included at two players", () => {
    const s = at(4, 50, "roles")
    expect(refusal(() => by(s, 0, { type: "propose", first: 2, last: 2 }))).toBe("INVALID_TARGET")
    expect(refusal(() => by(s, 0, { type: "propose", first: 2, last: 4 }))).toBe("INVALID_CHOICE")
    const two = at(2, 50, "roles")
    expect(everyone(by(two, 0, { type: "propose", first: JARVIS, last: 1 }), "accept").named).toEqual([JARVIS, 1])
  })
})
