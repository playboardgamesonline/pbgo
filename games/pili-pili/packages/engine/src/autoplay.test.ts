import { describe, expect, it } from "vitest"
import { betFor, cardFor } from "./autoplay"
import { allowedBets } from "./machine"
import { betAll, cardIn, layout, refusal, waiting } from "./test-utils"
import { autoPlayFor, autoPlayStep } from "./flow"

// Playing for an absent player: one legal move, always the same for the same state, and only for a player the game waits for.

describe("an absent player", () => {
  it("bets the number of its strong cards, as near as the rules allow", () => {
    const s = layout({ mission: "bet-kept-3", hands: [["n-41", "n-50", "n-3"], ["n-1", "n-2", "joker"]] })
    expect(betFor(s, 0)).toBe(2)
    const last = { ...s, bets: [2, null] }
    expect(allowedBets(last, 1)).not.toContain(1)
    expect(betFor(last, 1)).toBe(0)
  })

  it("plays its strongest card while it wants a trick, the Joker at 56, and its weakest once it has its bet, the Joker at 0", () => {
    const s = layout({ hands: [["n-10", "joker"], ["n-1", "n-2"]], bets: [1, 0] })
    expect(cardFor(s, 0)).toEqual({ card: cardIn(s, "ann", "joker"), value: 56 })
    const done = layout({ hands: [["n-10", "joker"], ["n-1", "n-2"]], bets: [0, 1] })
    expect(cardFor(done, 0)).toEqual({ card: cardIn(done, "ann", "joker"), value: 0 })
    const plain = layout({ hands: [["n-10", "n-30"], ["n-1", "n-2"]], bets: [0, 1] })
    expect(cardFor(plain, 0)).toEqual({ card: cardIn(plain, "ann", "n-10") })
  })

  it("is played for only when the game waits for it, and says what it did", () => {
    const s = layout({ hands: [["n-10"], ["n-1"]] })
    expect(refusal(() => autoPlayFor(s, "bob"))).toBe("NOT_WAITING")
    const played = autoPlayStep(s, "ann")
    expect(played.events.map((entry) => entry.event.kind)).toEqual(["bet"])
    expect(autoPlayFor(s, "ann")).toEqual(played.state)
  })

  it("chooses in every step of the missions, and the round goes on", () => {
    const steps = [
      betAll(layout({ mission: "pass-2-cw-6", hands: [["n-1", "n-2", "n-3"], ["n-4", "n-5", "n-6"]] }), [1, 1]),
      betAll(layout({ mission: "partner-3", hands: [["n-1"], ["n-4"], ["n-7"]] }), [0, 0, 0]),
      betAll(layout({ mission: "together-4", hands: [["n-1", "joker"], ["n-4", "n-5"]] }), [1, 0]),
      layout({ mission: "swap-5", hands: [["n-1"], ["n-4"]], bets: [1, 1], stage: "pick", taken: [[[0, "n-50"], [1, "n-2"]]] }),
    ]
    for (const start of steps) {
      let s = start
      const stage = s.stage
      for (const who of waiting(start)) s = autoPlayFor(s, who)
      expect(s.stage, stage).not.toBe(stage === "play" ? "bet" : stage)
      expect(waiting(s).length).toBeGreaterThan(0)
    }
  })
})
