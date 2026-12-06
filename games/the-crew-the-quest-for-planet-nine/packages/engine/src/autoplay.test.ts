import { describe, expect, it } from "vitest"
import { autoPlayFor, plainAction } from "./autoplay"
import { GAME } from "./game"
import { verdictOf } from "./judge"
import { act, card, idAt, newState, playOne, playTrick, playUntil, refusal, rigged, seedOf, toPlay, viewOf, waiting } from "./test-utils"
import type { State } from "./types"

describe("playing for an absent player", () => {
  it("refuses a player the game does not wait for, or who is not at the table (NOT_WAITING)", () => {
    const s = newState(4, seedOf(1))
    const idle = s.seats.find((id) => !waiting(s).includes(id))!
    expect(refusal(() => autoPlayFor(s, idle))).toBe("NOT_WAITING")
    expect(refusal(() => autoPlayFor(s, "zed"))).toBe("NOT_WAITING")
  })

  it("seats JARVIS after the commander", () => {
    const s = newState(2, seedOf(1))
    expect(plainAction(s, idAt(s, s.commander))).toEqual({ type: "seatJarvis", playerId: idAt(s, s.commander), after: "commander" })
  })

  it("takes the first task card left", () => {
    const s = newState(4, seedOf(1), 4)
    const who = idAt(s, s.commander)
    expect(plainAction(s, who)).toEqual({ type: "take", playerId: who, task: 0 })
    const t = act(s, { type: "take", playerId: who, task: 0 })
    expect(plainAction(t, waiting(t)[0]!)).toMatchObject({ type: "take", task: 1 })
  })

  it("keeps the tokens as laid, answers no, and picks the first member the commander may pick, clockwise from the commander's left", () => {
    const tokens = newState(4, seedOf(1), 23)
    const commander = idAt(tokens, tokens.commander)
    expect(plainAction(tokens, commander)).toEqual({ type: "skip", playerId: commander })
    const decision = newState(4, seedOf(1), 20)
    const left = (decision.commander + 1) % 4
    expect(plainAction(decision, idAt(decision, left))).toEqual({ type: "answer", playerId: idAt(decision, left), yes: false })
    const pick = playUntil(decision, (s) => viewOf(s, null).phase.kind === "pick")
    expect(plainAction(pick, idAt(pick, pick.commander))).toEqual({ type: "pick", playerId: idAt(pick, pick.commander), member: left })
    // In the distribution, the first member who keeps it even: the member on the left has the two tasks of the larger share already
    const distribution = playUntil(newState(4, seedOf(1), 24), (s) => s.tasks[1]!.owner !== null && viewOf(s, null).phase.kind === "pick")
    expect(distribution.tasks.map((task) => task.owner).slice(0, 2)).toEqual([left, left])
    expect(plainAction(distribution, idAt(distribution, distribution.commander))).toMatchObject({ type: "pick", member: (left + 1) % 4 })
  })

  it("plays the first card the rules let them play, JARVIS's for the commander on its turn", () => {
    const s = toPlay(
      rigged(4, {
        hands: [["pink-5", "rocket-4"], ["blue-9", "pink-9"], ["green-3", "yellow-7"], ["pink-1", "yellow-9"]],
        tasks: [{ card: "yellow-1", owner: 2 }],
      }),
    )
    expect(plainAction(s, idAt(s, 0))).toEqual({ type: "play", playerId: idAt(s, 0), card: card(s, "pink-5") })
    const t = playTrick(s, ["pink-5"])
    expect(plainAction(t, idAt(t, 1))).toEqual({ type: "play", playerId: idAt(t, 1), card: card(t, "pink-9") })
    const jarvis = rigged(2, {
      hands: [["pink-3", "rocket-4"], ["pink-8", "green-2"]],
      jarvis: { up: ["blue-1", "pink-1", "yellow-7", "yellow-2", "rocket-1", "pink-6", "blue-9"], down: ["green-1", "pink-9", "yellow-9", "blue-3", "green-8", "yellow-5", "rocket-2"] },
      order: [0, 2, 1],
      tasks: [{ card: "green-9", owner: 1 }],
    })
    const u = playTrick(jarvis, ["pink-3"])
    expect(plainAction(u, idAt(u, 0))).toEqual({ type: "play", playerId: idAt(u, 0), card: card(u, "pink-1") })
  })

  it("deals the next attempt for the commander of an attempt lost with no clock, and waits for nobody during the break", () => {
    const s = rigged(4, {
      hands: [["pink-5", "rocket-4"], ["pink-9", "blue-9"], ["rocket-2", "yellow-7"], ["pink-1", "yellow-9"]],
      tasks: [{ card: "pink-9", owner: 1 }],
    })
    const lost = playTrick(s, ["pink-5", "pink-9", "rocket-2", "pink-1"])
    expect(verdictOf(lost)?.kind).toBe("lost")
    expect(plainAction(lost, idAt(lost, 0))).toEqual({ type: "deal", playerId: idAt(lost, 0) })
    const t = playTrick(s, ["pink-5", "pink-9", "rocket-2"])
    const resting = act(t, { type: "play", playerId: idAt(t, 3), card: card(t, "pink-1"), at: 5_000 } as never)
    expect(refusal(() => autoPlayFor(resting, idAt(resting, 0)))).toBe("NOT_WAITING")
  })

  it("gives the same move every time for the same state, and starts the break when its move loses an attempt at a time", () => {
    const s = newState(3, seedOf(9), 3)
    expect(autoPlayFor(s, waiting(s)[0]!)).toEqual(autoPlayFor(s, waiting(s)[0]!))
    // The move that loses the first attempt, at the first seed whose first attempt is lost by plain moves
    let found = false
    for (let i = 0; i < 10 && !found; i++) {
      let before: State = newState(3, seedOf(i), 3)
      while (verdictOf(playOne(before)) === null) before = playOne(before)
      if (verdictOf(playOne(before))!.kind !== "lost") continue
      found = true
      const who = waiting(before)[0]!
      expect(autoPlayFor(before, who, 1_000).break).toBeDefined()
      expect(autoPlayFor(before, who).break).toBeUndefined()
    }
    expect(found).toBe(true)
  })

  it.each([2, 3, 4, 5])("plays a whole game of mission 1 at %i players to its end, each move legal", (n) => {
    for (let i = 0; i < 3; i++) {
      let s = newState(n, seedOf(10 * n + i))
      for (let moves = 0; moves < 3_000 && !GAME.isOver(s); moves++) s = playOne(s)
      expect(GAME.isOver(s)).toBe(true)
      expect(viewOf(s, null).results?.coop).toBe("won")
    }
  })
})
