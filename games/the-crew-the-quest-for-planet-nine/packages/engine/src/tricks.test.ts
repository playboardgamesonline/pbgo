import { describe, expect, it } from "vitest"
import type { CardKey } from "./catalogue"
import { verdictOf } from "./judge"
import { JARVIS } from "./machine"
import { act, card, handOf, idAt, names, newState, playCard, playTrick, playUntil, refusal, rigged, said, seedOf, toPlay, viewOf, waiting } from "./test-utils"
import type { State } from "./types"

/** A task nobody can fulfil in these tricks: its card is in no hand, so the attempt goes on. */
const OPEN_TASK = [{ card: "yellow-1" as const, owner: 3 }]

/** Four players, the commander (the rocket 4) in seat 0, three cards each. */
const fourHands = (): State =>
  rigged(4, {
    hands: [
      ["pink-5", "rocket-4", "blue-2"],
      ["pink-9", "blue-9", "rocket-1"],
      ["green-3", "yellow-7", "rocket-2"],
      ["pink-1", "yellow-9", "green-9"],
    ],
    tasks: OPEN_TASK,
  })

const winnerOfLast = (s: State) => viewOf(s, null).lastTrick!.winner

describe("a trick (pp. 3–4)", () => {
  it("is led by the commander first, with any card (p. 10)", () => {
    const s = toPlay(fourHands())
    expect(waiting(s)).toEqual([idAt(s, 0)])
    expect(viewOf(s, idAt(s, 0)).me!.playable.sort()).toEqual([card(s, "pink-5"), card(s, "rocket-4"), card(s, "blue-2")].sort())
  })

  it("makes the others follow the suit led while they hold it, a rocket included (MUST_FOLLOW_SUIT)", () => {
    const s = playCard(fourHands(), "pink-5")
    expect(refusal(() => act(s, { type: "play", playerId: idAt(s, 1), card: card(s, "blue-9") }))).toBe("MUST_FOLLOW_SUIT")
    expect(refusal(() => act(s, { type: "play", playerId: idAt(s, 1), card: card(s, "rocket-1") }))).toBe("MUST_FOLLOW_SUIT")
    expect(viewOf(s, idAt(s, 1)).me!.playable).toEqual([card(s, "pink-9")])
  })

  it("lets a member with none of the suit led play any card", () => {
    const s = playTrick(fourHands(), ["pink-5", "pink-9"])
    expect(viewOf(s, idAt(s, 2)).me!.playable.sort()).toEqual([card(s, "green-3"), card(s, "yellow-7"), card(s, "rocket-2")].sort())
  })

  it("is won by the highest card of the suit led when no rocket is played, and its winner leads the next one (p. 4)", () => {
    const s = playTrick(fourHands(), ["pink-5", "pink-9", "yellow-7", "pink-1"])
    expect(winnerOfLast(s)).toBe(1)
    expect(waiting(toPlay(s))).toEqual([idAt(s, 1)])
    expect(viewOf(s, null).trick).toEqual([])
    expect(viewOf(s, null).lastTrick!.plays.map((play) => play.card.type)).toEqual(["pink-5", "pink-9", "yellow-7", "pink-1"])
  })

  it("is won by a rocket over the suit led, and by the highest rocket over the others (p. 4)", () => {
    let s = playTrick(fourHands(), ["pink-5", "pink-9", "yellow-7", "pink-1"])
    s = playTrick(s, ["blue-9", "rocket-2", "yellow-9", "blue-2"])
    expect(winnerOfLast(s)).toBe(2)
    s = playTrick(s, ["green-3", "green-9", "rocket-4", "rocket-1"])
    expect(winnerOfLast(s)).toBe(0)
    expect(viewOf(s, null).members.map((member) => member.tricks)).toEqual([1, 1, 1, 0])
  })

  it("says each card and the winner in the log", () => {
    const s = playTrick(fourHands(), ["pink-5", "pink-9", "yellow-7"])
    const { events } = said(s, { type: "play", playerId: idAt(s, 3), card: card(s, "pink-1") })
    expect(events.map(({ event }) => event)).toEqual([
      { kind: "play", member: 3, card: { id: card(s, "pink-1"), type: "pink-1" } },
      { kind: "trick", number: 1, winner: 1, card: { id: card(s, "pink-9"), type: "pink-9" } },
    ])
  })

  it("refuses a card of another hand or none (UNKNOWN_CARD), a move out of turn (NOT_YOUR_TURN) and a card that is not a number (INVALID_ACTION)", () => {
    const s = toPlay(fourHands())
    expect(refusal(() => act(s, { type: "play", playerId: idAt(s, 0), card: card(s, "pink-9") }))).toBe("UNKNOWN_CARD")
    expect(refusal(() => act(s, { type: "play", playerId: idAt(s, 0), card: 9_999 }))).toBe("UNKNOWN_CARD")
    expect(refusal(() => act(s, { type: "play", playerId: idAt(s, 2), card: card(s, "green-3") }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => act(s, { type: "play", playerId: idAt(s, 0), card: "pink-5" as unknown as number }))).toBe("INVALID_ACTION")
  })

  it("refuses what is not an action of the game, a player who is not at the table, and an action of another step", () => {
    const s = toPlay(fourHands())
    expect(refusal(() => act(s, null as never))).toBe("INVALID_ACTION")
    expect(refusal(() => act(s, { type: "fly", playerId: idAt(s, 0) } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => act(s, { type: "play", card: card(s, "pink-5") } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => act(s, { type: "play", playerId: "zed", card: card(s, "pink-5") }))).toBe("UNKNOWN_PLAYER")
    expect(refusal(() => act(s, { type: "take", playerId: idAt(s, 0), task: 0 }))).toBe("INVALID_PHASE")
    expect(refusal(() => act(s, { type: "deal", playerId: idAt(s, 0) }))).toBe("INVALID_PHASE")
  })

  it("leaves the state it was given as it was, refused or played", () => {
    const s = toPlay(fourHands())
    const before = structuredClone(s)
    refusal(() => act(s, { type: "play", playerId: idAt(s, 0), card: card(s, "pink-9") }))
    act(s, { type: "play", playerId: idAt(s, 0), card: card(s, "pink-5") })
    expect(s).toEqual(before)
  })
})

describe("an attempt's tricks (pp. 8, 10)", () => {
  /** Three players: seat 0 holds the four rockets, the 9s, the 8s, the pink 7 and the 40th card, the yellow 1, which it never gets to play. */
  const threeHands = (): State =>
    rigged(3, {
      hands: [
        ["rocket-1", "rocket-2", "rocket-3", "rocket-4", "pink-9", "blue-9", "green-9", "yellow-9", "pink-8", "blue-8", "green-8", "yellow-8", "pink-7", "yellow-1"],
        ["pink-1", "pink-2", "pink-3", "pink-4", "pink-5", "pink-6", "blue-1", "blue-2", "blue-3", "blue-4", "blue-5", "blue-6", "blue-7"],
        ["green-1", "green-2", "green-3", "green-4", "green-5", "green-6", "green-7", "yellow-2", "yellow-3", "yellow-4", "yellow-5", "yellow-6", "yellow-7"],
      ],
      tasks: [{ card: "yellow-1", owner: 0 }],
    })

  it("are 13 at three players: the 40th card stays in its hand, and a task still open after the last one loses the attempt (open point \"when an attempt ends\")", () => {
    const s = playUntil(threeHands(), (state) => verdictOf(state) !== null)
    expect(s.tricks).toHaveLength(13)
    expect(handOf(s, 0)).toEqual(["yellow-1"])
    expect(verdictOf(s)).toEqual({ kind: "lost", reason: "open", trick: 13 })
    expect(viewOf(s, null).phase).toMatchObject({ kind: "lost", reason: "open", trick: 13 })
  })

  it("are 13 at two players, 10 at four and 8 at five", () => {
    expect([2, 3, 4, 5].map((n) => viewOf(newState(n), null).tricksPerAttempt)).toEqual([13, 13, 10, 8])
  })
})

describe("JARVIS at two players (pp. 19–20)", () => {
  /** The commander (the rocket 4) in seat 0, JARVIS seated after them; JARVIS's face-up cards have no green, a green 1 lies face down. */
  const jarvisTable = (): State =>
    rigged(2, {
      hands: [
        ["pink-3", "blue-5", "rocket-4"],
        ["pink-8", "green-2", "yellow-4"],
      ],
      jarvis: {
        up: ["pink-1", "blue-9", "yellow-7", "yellow-2", "rocket-1", "pink-6", "blue-1"],
        down: ["green-1", "pink-9", "yellow-9", "blue-3", "green-8", "yellow-5", "rocket-2"],
      },
      order: [0, JARVIS, 1],
      tasks: [{ card: "green-9", owner: 1 }],
    })

  it("is played by the commander, who is waited for on its turn and offered its cards", () => {
    const s = playCard(jarvisTable(), "pink-3")
    expect(waiting(s)).toEqual([idAt(s, 0)])
    expect(viewOf(s, idAt(s, 0)).phase).toMatchObject({ kind: "play", member: JARVIS })
    expect(viewOf(s, idAt(s, 0)).me!.playable.sort()).toEqual([card(s, "pink-1"), card(s, "pink-6")].sort())
    expect(viewOf(s, idAt(s, 1)).me!.playable).toEqual([])
  })

  it("plays its face-up cards only, and follows suit with them only: a face-down card is not its own yet", () => {
    const s = playCard(jarvisTable(), "pink-3")
    expect(refusal(() => act(s, { type: "play", playerId: idAt(s, 0), card: card(s, "pink-9") }))).toBe("UNKNOWN_CARD")
    expect(refusal(() => act(s, { type: "play", playerId: idAt(s, 0), card: card(s, "blue-9") }))).toBe("MUST_FOLLOW_SUIT")
    expect(refusal(() => act(s, { type: "play", playerId: idAt(s, 1), card: card(s, "pink-6") }))).toBe("NOT_YOUR_TURN")
  })

  it("turns up the face-down card under a card it played once the trick is complete", () => {
    const s = playTrick(jarvisTable(), ["pink-3", "pink-6"])
    expect(names(s, s.jarvis!.down.filter((one): one is number => one !== null))).toContain("yellow-5")
    const { state, events } = said(s, { type: "play", playerId: idAt(s, 1), card: card(s, "pink-8") })
    expect(events.at(-1)!.event).toEqual({ kind: "turned", cards: [{ id: card(state, "yellow-5"), type: "yellow-5" }] })
    expect(names(state, state.jarvis!.up.filter((one): one is number => one !== null))).toContain("yellow-5")
    expect(state.jarvis!.down[5]).toBeNull()
    expect(viewOf(state, null).members[JARVIS]!.rows).toEqual({
      up: ["pink-1", "blue-9", "yellow-7", "yellow-2", "rocket-1", "yellow-5", "blue-1"].map((key) => ({ id: card(state, key as CardKey), type: key })),
      down: [true, true, true, true, true, false, true],
    })
  })

  it("plays any face-up card when it has none of the suit led, and leads through the commander when it wins", () => {
    let s = playTrick(jarvisTable(), ["pink-3", "pink-6", "pink-8"])
    s = playTrick(s, ["green-2", "blue-5"])
    expect(viewOf(s, idAt(s, 0)).me!.playable).toHaveLength(7)
    s = toPlay(playCard(s, "rocket-1"))
    expect(winnerOfLast(s)).toBe(JARVIS)
    expect(waiting(s)).toEqual([idAt(s, 0)])
    expect(viewOf(s, null).phase).toMatchObject({ kind: "play", member: JARVIS })
  })

  it("is seated by the commander after themselves or after the other player, for the whole attempt (open point \"where it sits\")", () => {
    const s = newState(2, seedOf(5))
    const commander = s.commander
    const other = 1 - commander
    expect(viewOf(s, null).phase).toEqual({ kind: "seat" })
    expect(waiting(s)).toEqual([idAt(s, commander)])
    expect(refusal(() => act(s, { type: "seatJarvis", playerId: idAt(s, other), after: "commander" }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => act(s, { type: "seatJarvis", playerId: idAt(s, commander), after: "nowhere" as never }))).toBe("INVALID_CHOICE")
    expect(act(s, { type: "seatJarvis", playerId: idAt(s, commander), after: "commander" }).order).toEqual([commander, JARVIS, other])
    const { state, events } = said(s, { type: "seatJarvis", playerId: idAt(s, commander), after: "player" })
    expect(state.order).toEqual([commander, other, JARVIS])
    expect(events.map(({ event }) => event)).toEqual([{ kind: "seat", after: "player" }])
    expect(state.phase).toBe("take")
  })

  it("is no player: the view names nobody for it, and shows its card count and its rows", () => {
    const view = viewOf(jarvisTable(), null)
    expect(view.members.map((member) => member.playerId)).toEqual(["ann", "bob", null])
    expect(view.members[JARVIS]).toMatchObject({ cards: 14, radio: null })
    expect(view.members[0]!.rows).toBeNull()
  })
})
