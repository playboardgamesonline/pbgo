import type { PlayerView } from "@pili-pili/engine"
import { describe, expect, it } from "vitest"
import { NO_CHOICE, playReady, pressHand, pressPlayer, pressTrick, type Step, stepOf, targetsOf, validChoice } from "./turn"

// A view reduced to what the rules of the presses read
const viewOf = (phase: PlayerView["phase"], hand: { id: number; type: string | null }[], more: Partial<PlayerView["me"]> = {}, mission: PlayerView["mission"] = null): PlayerView =>
  ({
    me: { id: "a", hand, playable: hand.map((card) => card.id), bets: [], passing: null, partner: null, chosen: null, giving: null, ...more },
    players: ["a", "b", "c"].map((id) => ({ id })),
    phase,
    mission,
    tricks: 5,
  }) as unknown as PlayerView

describe("the presses of the board", () => {
  it("bets with the allowed numbers on the viewer's turn only", () => {
    expect(stepOf(viewOf({ kind: "bet", player: "a", allowed: [0, 2, 3] }, []))).toEqual({ kind: "bet", allowed: [0, 2, 3], tricks: 5 })
    expect(stepOf(viewOf({ kind: "bet", player: "b", allowed: [0] }, [])).kind).toBe("none")
  })

  it("plays a picked card on the trick, and asks the Joker's value first", () => {
    const view = viewOf({ kind: "play", player: "a" }, [{ id: 1, type: "n-4" }, { id: 2, type: "joker" }])
    const step = stepOf(view)
    const pick = pressHand(step, NO_CHOICE, 1)
    expect(pick).toEqual({ kind: "choose", choice: { cards: [1] } })
    expect(playReady(step, { cards: [1] })).toBe(true)
    expect(pressTrick(view, step, { cards: [1] })).toEqual({ kind: "send", action: { type: "play", card: 1 } })
    expect(pressTrick(view, step, { cards: [2] })).toEqual({ kind: "joker", card: 2 })
  })

  it("plays a hidden card (Blind) with the Joker's strongest value, 0 with Reversed", () => {
    const view = viewOf({ kind: "play", player: "a" }, [{ id: 7, type: null }])
    expect(pressTrick(view, stepOf(view), { cards: [7] })).toEqual({ kind: "send", action: { type: "play", card: 7, value: 56 } })
    const reversed = viewOf({ kind: "play", player: "a" }, [{ id: 7, type: null }], {}, { kind: "reversed" } as PlayerView["mission"])
    expect(pressTrick(reversed, stepOf(reversed), { cards: [7] })).toEqual({ kind: "send", action: { type: "play", card: 7, value: 0 } })
  })

  it("passes the count of cards to the neighbour in the arrow's direction", () => {
    const hand = [1, 2, 3].map((id) => ({ id, type: `n-${id}` }))
    const step = stepOf(viewOf({ kind: "pass", count: 2, direction: "ccw" }, hand)) as Extract<Step, { kind: "pass" }>
    expect(step.to).toBe("c")
    expect(targetsOf(step, { cards: [1] })).toEqual([])
    const choice = { cards: [1, 2] }
    expect(targetsOf(step, choice)).toEqual(["c"])
    expect(pressPlayer(step, choice, "c")).toEqual({ kind: "send", action: { type: "pass", cards: [1, 2] } })
    // a third pick drops the first
    expect(pressHand(step, choice, 3)).toEqual({ kind: "choose", choice: { cards: [2, 3] } })
  })

  it("picks a partner or a player to swap with among the others", () => {
    const partner = stepOf(viewOf({ kind: "partner" }, []))
    expect(targetsOf(partner, NO_CHOICE)).toEqual(["b", "c"])
    expect(pressPlayer(partner, NO_CHOICE, "b")).toEqual({ kind: "send", action: { type: "partner", target: "b" } })
    const pick = stepOf(viewOf({ kind: "pick", player: "a" }, []))
    expect(pressPlayer(pick, NO_CHOICE, "c")).toEqual({ kind: "send", action: { type: "swap", target: "c" } })
  })

  it("drops a pick that left the hand", () => {
    const view = viewOf({ kind: "play", player: "a" }, [{ id: 1, type: "n-4" }])
    expect(validChoice(view, { cards: [9] })).toBe(NO_CHOICE)
  })
})
