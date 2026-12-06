import { describe, expect, it } from "vitest"
import type { CardKey } from "./catalogue"
import { JARVIS } from "./machine"
import { act, card, idAt, playCard, playTrick, refusal, rigged, said, toPlay, viewOf, waiting } from "./test-utils"
import type { State } from "./types"

/** Four players, the commander (the rocket 4) in seat 0, whose pinks are the 2, the 5 and the 8 and whose only blue is the 2. Nobody can fulfil the one task. */
const table = (mission = 1, named: number[] = []): State =>
  rigged(4, {
    mission,
    hands: [
      ["pink-5", "rocket-4", "blue-2", "pink-2", "pink-8"],
      ["pink-9", "blue-9", "rocket-1", "green-5", "yellow-3"],
      ["green-3", "yellow-7", "rocket-2", "blue-4", "green-1"],
      ["pink-1", "yellow-9", "green-9", "blue-6", "yellow-2"],
    ],
    tasks: [{ card: "yellow-1", owner: 3 }],
    named,
  })

const ids = (s: State, seats: number[]) => seats.map((seat) => idAt(s, seat))
const skip = (s: State, seat: number) => act(s, { type: "skip", playerId: idAt(s, seat) })
const talk = (s: State, seat: number, key: CardKey) => act(s, { type: "communicate", playerId: idAt(s, seat), card: card(s, key) })

describe("the window before a trick (open point \"communication before a trick\")", () => {
  it("waits for every player who may still communicate, in any order", () => {
    const s = table()
    expect(waiting(s)).toEqual(ids(s, [0, 1, 2, 3]))
    expect(viewOf(s, null).phase).toEqual({ kind: "window", trick: 1, pending: ids(s, [0, 1, 2, 3]) })
    expect(viewOf(s, idAt(s, 0)).me!.playable).toEqual([])
    const t = skip(skip(s, 3), 1)
    expect(waiting(t)).toEqual(ids(s, [0, 2]))
  })

  it("closes once the others have said \"nothing more\": the leader's card is the leader's own (reading 4)", () => {
    const s = [1, 2, 3].reduce(skip, table())
    expect(waiting(s)).toEqual(ids(s, [0]))
    expect(viewOf(s, null).phase).toEqual({ kind: "play", trick: 1, member: 0, led: null })
    expect(viewOf(s, idAt(s, 0)).me!.playable).toHaveLength(5)
    expect(act(s, { type: "play", playerId: idAt(s, 0), card: card(s, "pink-5") }).trick).toHaveLength(1)
  })

  it("refuses the lead while it waits for the others (NOT_YOUR_TURN), and lets the leader pass too", () => {
    const s = skip(table(), 1)
    expect(refusal(() => act(s, { type: "play", playerId: idAt(s, 0), card: card(s, "pink-5") }))).toBe("NOT_YOUR_TURN")
    const t = skip(s, 0)
    expect(waiting(t)).toEqual(ids(s, [2, 3]))
    expect(waiting(skip(skip(t, 2), 3))).toEqual(ids(s, [0]))
  })

  it("refuses a second \"nothing more\" (NOT_YOUR_TURN) and one during a trick (INVALID_PHASE)", () => {
    const s = skip(table(), 1)
    expect(refusal(() => skip(s, 1))).toBe("NOT_YOUR_TURN")
    const t = playCard(s, "pink-5")
    expect(refusal(() => skip(t, 2))).toBe("INVALID_PHASE")
  })

  it("opens again before every trick, for who may still communicate", () => {
    const s = talk(table(), 2, "green-3")
    const t = playTrick(s, ["pink-5", "pink-9", "green-1", "pink-1"])
    expect(viewOf(t, null).phase).toEqual({ kind: "window", trick: 2, pending: ids(t, [0, 1, 3]) })
  })

  it("waits for the two players at two players: JARVIS has no radio (open point \"a crew member in the special rules\")", () => {
    const s = rigged(2, {
      hands: [
        ["pink-3", "rocket-4"],
        ["pink-8", "green-2"],
      ],
      jarvis: { up: ["pink-1", "blue-9", "yellow-7", "yellow-2", "rocket-1", "pink-6", "blue-1"], down: ["green-1", "pink-9", "yellow-9", "blue-3", "green-8", "yellow-5", "rocket-2"] },
      order: [0, JARVIS, 1],
      tasks: [{ card: "green-9", owner: 1 }],
    })
    expect(waiting(s)).toEqual(ids(s, [0, 1]))
    expect(viewOf(s, null).members[JARVIS]!.radio).toBeNull()
  })
})

describe("a radio communication (pp. 5–7)", () => {
  it("offers the highest card of a color with the token on top, the only one in the middle, the lowest at the bottom; never a rocket nor a card between two (open point \"the only card\")", () => {
    const s = table()
    expect(viewOf(s, idAt(s, 0)).me!.communicable).toEqual([
      { card: card(s, "blue-2"), place: "middle" },
      { card: card(s, "pink-2"), place: "bottom" },
      { card: card(s, "pink-8"), place: "top" },
    ])
  })

  it("lays the card with its token, the place following from the hand (reading 8): the card stays in the hand, everybody sees it, the log says so", () => {
    const s = table()
    const { state, events } = said(s, { type: "communicate", playerId: idAt(s, 0), card: card(s, "pink-8") })
    expect(events.map(({ event }) => event)).toEqual([{ kind: "communicate", member: 0, card: { id: card(s, "pink-8"), type: "pink-8" }, place: "top" }])
    expect(state.hands[0]).toContain(card(s, "pink-8"))
    for (const viewer of [null, ...state.seats]) expect(viewOf(state, viewer).members[0]!.radio).toEqual({ card: { id: card(s, "pink-8"), type: "pink-8" }, place: "top", red: false })
    expect(viewOf(state, idAt(s, 0)).me!.communicable).toEqual([])
  })

  it("puts the token in the middle of an only card, at the bottom of a lowest one", () => {
    expect(talk(table(), 0, "blue-2").radio[0]!.place).toBe("middle")
    expect(talk(table(), 0, "pink-2").radio[0]!.place).toBe("bottom")
  })

  it("refuses a rocket or a card between two of its color (CANNOT_COMMUNICATE), a card of another hand (UNKNOWN_CARD), a card that is not a number (INVALID_ACTION)", () => {
    const s = table()
    expect(refusal(() => talk(s, 0, "rocket-4"))).toBe("CANNOT_COMMUNICATE")
    expect(refusal(() => talk(s, 0, "pink-5"))).toBe("CANNOT_COMMUNICATE")
    expect(refusal(() => talk(s, 0, "pink-9"))).toBe("UNKNOWN_CARD")
    expect(refusal(() => act(s, { type: "communicate", playerId: idAt(s, 0), card: "pink-8" as never }))).toBe("INVALID_ACTION")
  })

  it("is once per attempt (RADIO_USED), before a trick and never during one (INVALID_PHASE)", () => {
    const s = talk(table(), 0, "pink-8")
    expect(refusal(() => talk(s, 0, "blue-2"))).toBe("RADIO_USED")
    const t = playCard(s, "pink-5")
    expect(refusal(() => talk(t, 1, "pink-9"))).toBe("INVALID_PHASE")
  })

  it("opens the window again for the others, and a player who said \"nothing more\" may still communicate (reading 4)", () => {
    const s = skip(skip(table(), 1), 2)
    const t = talk(s, 3, "yellow-9")
    expect(waiting(t)).toEqual(ids(s, [0, 1, 2]))
    const u = talk(skip(t, 1), 1, "green-5")
    expect(waiting(u)).toEqual(ids(s, [0, 2]))
  })

  it("lets the leader communicate before leading, which opens the window again for the others", () => {
    const s = [1, 2, 3].reduce(skip, table())
    const t = talk(s, 0, "blue-2")
    expect(waiting(t)).toEqual(ids(s, [1, 2, 3]))
  })

  it("turns the token red once the card is played; the token never moves (p. 7)", () => {
    const s = talk(table(), 0, "pink-8")
    const t = playTrick(s, ["pink-8"])
    expect(viewOf(t, null).members[0]!.radio).toEqual({ card: null, place: "top", red: true })
  })

  it("comes back green with the next attempt (p. 5)", () => {
    const s = talk(table(), 0, "pink-8")
    expect(s.radio[0]).not.toBeNull()
    const lost = { ...s, tasks: [{ card: "pink-8" as const, token: null, owner: 3 }] }
    const t = playTrick(lost, ["pink-8", "pink-9", "green-1", "pink-1"])
    expect(viewOf(t, null).phase).toMatchObject({ kind: "lost", reason: "task" })
    expect(act(t, { type: "deal", playerId: idAt(t, 0) }).radio).toEqual([null, null, null, null])
  })
})

describe("the dead zone and the disruption (p. 17)", () => {
  it("lays the card the same way in a dead zone, with the token red at once and no place", () => {
    const s = table(6)
    expect(viewOf(s, idAt(s, 0)).me!.communicable.map((one) => one.place)).toEqual([null, null, null])
    expect(refusal(() => talk(s, 0, "pink-5"))).toBe("CANNOT_COMMUNICATE")
    const t = talk(s, 0, "pink-8")
    expect(t.radio[0]).toEqual({ card: card(s, "pink-8"), place: null })
    expect(viewOf(t, null).members[0]!.radio).toEqual({ card: { id: card(s, "pink-8"), type: "pink-8" }, place: null, red: true })
  })

  it("allows no communication before the trick of the disruption: no window, the commander leads at once (RADIO_DISRUPTED)", () => {
    const s = table(18)
    expect(viewOf(s, null).phase).toEqual({ kind: "play", trick: 1, member: 0, led: null })
    expect(refusal(() => talk(s, 0, "pink-8"))).toBe("RADIO_DISRUPTED")
    expect(viewOf(s, idAt(s, 0)).me!.communicable).toEqual([])
    const t = playTrick(s, ["pink-5", "pink-9", "green-1", "pink-1"])
    expect(viewOf(t, null).phase).toEqual({ kind: "window", trick: 2, pending: ids(t, [0, 1, 2, 3]) })
  })

  it("waits for trick 3 with a disruption of 3", () => {
    const s = playTrick(table(19), ["pink-5", "pink-9", "green-1", "pink-1"])
    expect(viewOf(s, null).phase).toMatchObject({ kind: "play", trick: 2 })
    const t = playTrick(s, ["blue-9", "blue-4", "blue-6", "blue-2"])
    expect(viewOf(t, null).phase).toMatchObject({ kind: "window", trick: 3 })
  })
})

describe("mission 11's member with no radio", () => {
  it("is never waited for in the window, and may not communicate (RADIO_SILENCED)", () => {
    const s = table(11, [2])
    expect(waiting(s)).toEqual(ids(s, [0, 1, 3]))
    expect(refusal(() => talk(s, 2, "green-3"))).toBe("RADIO_SILENCED")
    expect(viewOf(s, idAt(s, 2)).me!.communicable).toEqual([])
  })
})

describe("the window, by plain moves", () => {
  it("passes for an absent player in the window, then plays the lead", () => {
    const s = toPlay(table())
    expect(viewOf(s, null).phase).toMatchObject({ kind: "play", trick: 1, member: 0 })
    expect(s.passed.sort()).toEqual([0, 1, 2, 3])
  })
})
