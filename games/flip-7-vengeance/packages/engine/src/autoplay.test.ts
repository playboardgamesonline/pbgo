import { type Rng, createRng, playFor, playOn, waitingPlayers } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { autoPlayFor } from "./autoplay"
import { GAME } from "./game"
import { cardIn, decisionOf, deckTitles, discardTitles, give, hit, layout, lineTitles, newState, problems, randomAction, refusal, seedOf, statusOf, stay, waiting } from "./test-utils"
import type { State } from "./types"

// An absent player is played for, one step at a time, by `autoPlayFor` (engine contract v2). It is a fallback to keep the table moving, not an
// AI: legal, complete, and always the same for the same state.

describe("playing for an absent player", () => {
  it("makes them stay on their turn when they may", () => {
    const state = autoPlayFor(layout({ lines: { ana: ["number-9", "minus-2"] }, deck: ["number-1"] }), "ana")
    expect(statusOf(state, "ana")).toBe("stayed")
    expect(deckTitles(state)[0]).toBe("number-1")
    expect(waiting(state)).toBe("bob")
  })

  it("makes them hit when they have nothing in front of them: they cannot stay", () => {
    const state = autoPlayFor(layout({ deck: ["number-5"] }), "ana")
    expect(lineTitles(state, "ana")).toEqual(["number-5"])
    expect(statusOf(state, "ana")).toBe("active")
  })

  it("plays a Modifier card on the next player clockwise who can get it, never on themselves when somebody else can", () => {
    const drawn = hit(layout({ deck: ["minus-6"] }), "ana")
    expect(lineTitles(autoPlayFor(drawn, "ana"), "bob")).toEqual(["minus-6"])
    // a busted player cannot get it: the next one clockwise who can is cleo
    const skipped = hit(layout({ lines: { bob: ["number-5", "number-5"] }, status: { bob: "busted" }, deck: ["minus-6"] }), "ana")
    expect(lineTitles(autoPlayFor(skipped, "ana"), "cleo")).toEqual(["minus-6"])
    // a player who has stayed can
    const stayed = hit(layout({ lines: { bob: ["number-5"] }, status: { bob: "stayed" }, deck: ["minus-6"] }), "ana")
    expect(lineTitles(autoPlayFor(stayed, "ana"), "bob")).toEqual(["number-5", "minus-6"])
  })

  it("makes them hit when The Zero is in their line", () => {
    const state = autoPlayFor(layout({ lines: { ana: ["zero", "number-9"] }, deck: ["number-5"] }), "ana")
    expect(lineTitles(state, "ana")).toEqual(["zero", "number-9", "number-5"])
  })

  it("plays a Just One More and a Flip Four on the next player clockwise who can get them", () => {
    const more = hit(layout({ deck: ["just-one-more", "number-6"] }), "ana")
    const played = autoPlayFor(more, "ana")
    expect(lineTitles(played, "bob")).toEqual(["number-6"])
    expect(statusOf(played, "bob")).toBe("stayed")
    const four = hit(layout({ deck: ["flip-four", "number-1", "number-2", "number-3", "number-4"] }), "ana")
    expect(lineTitles(autoPlayFor(four, "ana"), "bob")).toEqual(["number-1", "number-2", "number-3", "number-4"])
  })

  it("uses a Steal themselves, taking the first card clockwise that does not bust them", () => {
    const state = hit(layout({ lines: { ana: ["number-9"], bob: ["number-9", "number-5"], cleo: ["number-2"] }, deck: ["steal"] }), "ana")
    const played = autoPlayFor(state, "ana")
    // the steal is played on ana herself; then she is the one waited for, to take a card
    expect(waiting(played)).toBe("ana")
    const taken = autoPlayFor(played, "ana")
    // bob's 9 would bust her: she takes his 5
    expect(lineTitles(taken, "ana")).toEqual(["number-9", "number-5"])
    expect(statusOf(taken, "ana")).toBe("active")
  })

  it("takes the first card clockwise when every card would bust them", () => {
    const state = give(hit(layout({ lines: { ana: ["number-9"], bob: ["number-2", "number-3"], cleo: ["number-9"] }, deck: ["steal"] }), "ana"), "ana", "bob")
    const taken = autoPlayFor(state, "bob")
    // clockwise from bob: cleo's 9, then ana's 9; neither busts bob, so he takes cleo's
    expect(lineTitles(taken, "bob")).toEqual(["number-2", "number-3", "number-9"])
    expect(lineTitles(taken, "cleo")).toEqual([])
  })

  it("discards the first card of the next line clockwise that holds one, their own line last", () => {
    const state = hit(layout({ lines: { ana: ["number-9"], bob: [], cleo: ["number-4", "number-5"] }, deck: ["discard"] }), "ana")
    const played = autoPlayFor(state, "ana")
    expect(lineTitles(played, "cleo")).toEqual(["number-5"])
    expect(discardTitles(played).slice(0, 2)).toEqual(["discard", "number-4"])
  })

  it("swaps the first cards of the first two lines clockwise that hold one, their own line last", () => {
    const state = hit(layout({ lines: { ana: ["number-9"], bob: ["number-1", "number-2"], cleo: ["number-11"] }, deck: ["swap"] }), "ana")
    const played = autoPlayFor(state, "ana")
    expect(lineTitles(played, "bob")).toEqual(["number-11", "number-2"])
    expect(lineTitles(played, "cleo")).toEqual(["number-1"])
    expect(lineTitles(played, "ana")).toEqual(["number-9"])
    expect(cardIn(played, "ana", "number-9")).toBeTypeOf("number")
  })

  it("deals the next round when the Dealer is absent", () => {
    const over = stay(stay(stay(layout({ lines: { ana: ["number-5"], bob: ["number-6"], cleo: ["number-7"] }, deck: ["number-1", "number-2", "number-3"] }), "ana"), "bob"), "cleo")
    const state = autoPlayFor(over, "ana")
    expect(lineTitles(state, "bob")).toEqual(["number-1"])
    expect(problems(state)).toEqual([])
  })

  it("completes the step: the player is no longer waited for it", () => {
    const states = [
      layout({ lines: { ana: ["number-9"] } }),
      layout({ deck: ["number-5"] }),
      hit(layout({ deck: ["minus-4"] }), "ana"),
      stay(stay(stay(layout({ lines: { ana: ["number-5"], bob: ["number-6"], cleo: ["number-7"] } }), "ana"), "bob"), "cleo"),
    ]
    for (const state of states) {
      const who = waiting(state)!
      const next = autoPlayFor(state, who)
      expect(next, who).not.toEqual(state)
      expect(problems(next)).toEqual([])
      expect(GAME.waitingFor!(next).length).toBeLessThanOrEqual(1)
    }
  })

  it("refuses with NOT_WAITING a player the game does not wait for, a stranger, and anybody once the game is over", () => {
    const state = layout({ lines: { ana: ["number-9"] } })
    expect(refusal(() => autoPlayFor(state, "bob"))).toBe("NOT_WAITING")
    expect(refusal(() => autoPlayFor(state, "stranger"))).toBe("NOT_WAITING")
    const over = stay(stay(stay(layout({ lines: { ana: ["number-12"], bob: ["number-4"], cleo: ["number-3"] }, rounds: [[190, 150, 100]] }), "ana"), "bob"), "cleo")
    expect(refusal(() => autoPlayFor(over, "ana"))).toBe("NOT_WAITING")
  })

  it("is always the same for the same state: no random number, no clock", () => {
    const state = hit(layout({ lines: { ana: ["number-9"] }, deck: ["minus-8"] }), "ana")
    expect(autoPlayFor(state, "ana")).toEqual(autoPlayFor(structuredClone(state), "ana"))
  })

  it("is what the platform calls: playFor and waitingPlayers of the kit", () => {
    const state = layout({ lines: { ana: ["number-9"] } })
    expect(waitingPlayers(GAME, state)).toEqual(["ana"])
    expect(playFor(GAME, state, "ana")).toEqual(autoPlayFor(state, "ana"))
    expect(refusal(() => playFor(GAME, state, "bob"))).toBe("NOT_WAITING")
  })

  it("plays a whole game alone, for every player, to the end", () => {
    for (const [n, seed] of [
      [3, 1],
      [5, 2],
      [6, 3],
      [8, 4],
    ] as const) {
      const state = playOn(GAME, newState(n, seedOf(seed)), 20_000)
      expect(GAME.isOver(state), `${n} players`).toBe(true)
      expect(problems(state), `${n} players`).toEqual([])
    }
  })

  it("plays a game where only some players are absent, whatever the others do", () => {
    const rng: Rng = createRng(seedOf(11))
    let state: State = newState(4, seedOf(11))
    for (let i = 0; i < 20_000 && !GAME.isOver(state); i++) {
      const [who] = waitingPlayers(GAME, state)
      state = who === "ana" || rng() < 0.3 ? playFor(GAME, state, who!) : GAME.apply(state, randomAction(state, rng))
    }
    expect(GAME.isOver(state)).toBe(true)
  })

  it("chooses among the players a card can reach, as the view says", () => {
    const drawn = hit(layout({ deck: ["minus-6"] }), "ana")
    expect(decisionOf(drawn).targets).toContain("bob")
  })
})
