import { NEXT_ROUND, ROUND_BREAK_SECONDS, SYSTEM_PLAYER } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { autoPlayStep } from "./autoplay"
import { GAME } from "./game"
import { deal, deckTitles, discardTitles, give, hit, kinds, layout, lineTitles, problems, refusal, statusOf, stay, viewOf, waiting } from "./test-utils"
import { COUNT_SECONDS, type State } from "./types"

// "End of a round", "Calculate scores", "Starting the next round" and "End of the game" (booklet pages 5 to 7).

/** Every player stays at once, the last one ending the round. */
const allStay = (state: ReturnType<typeof layout>) => state.seats.reduce((now, id) => stay(now, id), state)

describe("the end of a round", () => {
  it("comes when every player has busted or stayed (p. 5): each scores their line, a busted player nothing (p. 1)", () => {
    let state = layout({ lines: { ana: ["number-9", "minus-2"], bob: ["number-6", "number-6"], cleo: ["number-12", "divide-2"] }, status: { bob: "busted" } })
    state = stay(state, "ana")
    const result = step(state, { type: "stay", playerId: "cleo" })
    expect(result.state.rounds).toEqual([[7, 0, 6]])
    expect(kinds(result)).toEqual(["stay", "end"])
    expect(result.events.at(-1)!.event).toEqual({ kind: "end", scores: [7, 0, 6] })
    expect(result.state.stack).toEqual([])
    expect(problems(result.state)).toEqual([])
  })

  it("comes at once with a Flip 7: its player scores 15 more and the players still active score as if they had stayed (pp. 1, 4; open point 16)", () => {
    const state = layout({ lines: { ana: ["number-1", "number-2", "number-3", "number-4", "number-5", "number-6"], bob: ["number-10"], cleo: ["number-8", "number-8"] }, status: { cleo: "busted" }, deck: ["number-7"] })
    const result = step(state, { type: "hit", playerId: "ana" })
    expect(kinds(result)).toEqual(["draw", "flip7", "end"])
    expect(result.state.rounds).toEqual([[28 + 15, 10, 0]])
    expect(result.state.stats[0]).toEqual({ busts: 0, flip7: 1 })
    expect(result.state.status).toEqual(["stayed", "stayed", "busted"])
    expect(problems(result.state)).toEqual([])
  })

  it("comes with a Flip 7 that holds the Lucky 13 and another 13 (open point 8)", () => {
    const state = layout({ lines: { ana: ["lucky-13", "number-1", "number-2", "number-3", "number-4", "number-5"] }, deck: ["number-13"] })
    const result = step(state, { type: "hit", playerId: "ana" })
    expect(kinds(result)).toContain("flip7")
    expect(result.state.rounds[0]![0]).toBe(13 + 13 + 15 + 15)
  })

  it("scores zero for a line that holds The Zero and made no Flip 7 (p. 8, open point 5)", () => {
    const state = layout({ lines: { ana: ["zero", "number-12"], bob: ["number-4"], cleo: ["number-3"] }, status: { ana: "stayed" }, stack: [{ kind: "turn", player: "bob" }] })
    expect(stay(stay(state, "bob"), "cleo").rounds).toEqual([[0, 4, 3]])
  })

  it("passes the deck to the left: that player is the Dealer of the next round, who deals it (p. 6)", () => {
    const state = allStay(layout({ dealer: "cleo", lines: { ana: ["number-1"], bob: ["number-2"], cleo: ["number-3"] } }))
    expect(viewOf(state, null).phase).toEqual({ kind: "between", dealer: "ana", clock: false })
    expect(waiting(state)).toBe("ana")
    expect(refusal(() => deal(state, "bob"))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => hit(state, "ana"))).toBe("INVALID_ACTION")
  })

  /** A round that ana and bob left by staying: cleo's stay ends it, and the Dealer of the next one is ana. */
  const lastToStay = () => stay(stay(layout({ dealer: "cleo", lines: { ana: ["number-1"], bob: ["number-2"], cleo: ["number-3"] }, deck: ["number-4", "number-5", "number-6"] }), "ana"), "bob")
  /** The same round ended at the time `at`: the server tells every action its time, so the break has its clock. */
  const rested = (at: number): State => step(lastToStay(), { type: "stay", playerId: "cleo", at } as Parameters<typeof step>[1]).state
  const BREAK = COUNT_SECONDS + ROUND_BREAK_SECONDS

  it("rests between two rounds: the action that ends a round starts the clock of the break, and nobody is waited for", () => {
    const state = rested(10_000)
    expect(state.break).toEqual({ endsAt: 10_000 + BREAK * 1000, seconds: BREAK })
    expect(waiting(state)).toBeUndefined()
    expect(GAME.isOver(state)).toBe(false)
    expect(viewOf(state, "bob").phase).toEqual({ kind: "between", dealer: "ana", clock: true })
    expect(problems(state)).toEqual([])
    // nobody deals a round that the clock deals, and no player sends the clock's action
    expect(refusal(() => deal(state, "ana"))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => step(state, { type: "nextRound", playerId: "ana" } as never))).toBe("INVALID_ACTION")
  })

  it("deals the next round when the break ends: the clock's action, at the time the break ends", () => {
    const state = rested(10_000)
    const due = GAME.nextDeadline!(state)!
    expect(due).toEqual({ at: 10_000 + BREAK * 1000, action: { type: NEXT_ROUND, playerId: SYSTEM_PLAYER, at: 10_000 + BREAK * 1000 } })
    const result = step(state, due.action)
    expect(kinds(result)[0]).toBe("round")
    expect(result.state.break).toBeUndefined()
    expect(GAME.nextDeadline!(result.state)).toBeNull()
    // ana, the new Dealer, dealt from her left: bob plays first
    expect(lineTitles(result.state, "bob")).toEqual(["number-4"])
    expect(waiting(result.state)).toBe("bob")
    expect(problems(result.state)).toEqual([])
  })

  it("rests too when the move played for an absent player ends the round", () => {
    const result = autoPlayStep(lastToStay(), "cleo", 10_000)
    expect(kinds(result).at(-1)).toBe("end")
    expect(result.state.break).toEqual({ endsAt: 10_000 + BREAK * 1000, seconds: BREAK })
    expect(waiting(result.state)).toBeUndefined()
  })

  it("has no clock while a round goes on, nor for a round that ended with no time, nor after the last round", () => {
    expect(GAME.nextDeadline!(layout({}))).toBeNull()
    expect(GAME.nextDeadline!(stay(lastToStay(), "cleo"))).toBeNull()
    // the round that ends the game has no break: the end screen opens after the count
    const last = stay(stay(layout({ lines: { ana: ["number-12"], bob: ["number-6"], cleo: ["number-7"] }, rounds: [[190, 0, 0]] }), "ana"), "bob")
    const over = step(last, { type: "stay", playerId: "cleo", at: 10_000 } as Parameters<typeof step>[1]).state
    expect(GAME.isOver(over)).toBe(true)
    expect(over.break).toBeUndefined()
    expect(GAME.nextDeadline!(over)).toBeNull()
    expect(waiting(over)).toBeUndefined()
  })

  it("keeps the lines of the round in front of the players until the next deal, which sends them to the discard pile, never into the draw pile (p. 6)", () => {
    const over = allStay(layout({ dealer: "cleo", lines: { ana: ["number-11"], bob: ["number-12"], cleo: ["minus-2"] }, deck: ["number-1", "number-2", "number-3"] }))
    expect(lineTitles(over, "ana")).toEqual(["number-11"])
    const swept = over.lines.flat()
    const result = step(over, { type: "deal", playerId: "ana" })
    expect(kinds(result)[0]).toBe("round")
    for (const id of swept) {
      expect(result.state.discard).toContain(id)
      expect(result.state.deck).not.toContain(id)
    }
    expect(discardTitles(result.state)).toEqual(expect.arrayContaining(["number-11", "number-12", "minus-2"]))
    // the new Dealer deals from their left: bob first, ana last
    expect(lineTitles(result.state, "bob")).toEqual(["number-1"])
    expect(lineTitles(result.state, "ana")).toEqual(["number-3"])
    expect(statusOf(result.state, "ana")).toBe("active")
    expect(waiting(result.state)).toBe("bob")
    expect(problems(result.state)).toEqual([])
  })

  it("comes at once with a Flip 7 that the deal makes, the deal unfinished (pp. 1, 4)", () => {
    // a deal half way, rigged: ana was dealt a −8 she plays on cleo, then the deal gives bob his seventh Number card
    const state = layout({
      dealer: "cleo",
      lines: { bob: ["number-1", "number-2", "number-3", "number-4", "number-5", "number-6"] },
      stack: [
        { kind: "deal", given: 1 },
        { kind: "resolve", player: "ana", card: "minus-8" },
      ],
      deck: ["number-7", "number-8"],
    })
    const played = give(state, "ana", "cleo")
    expect(played.rounds).toEqual([[0, 21 + 7 + 15, 0]])
    expect(lineTitles(played, "cleo")).toEqual(["minus-8"])
    expect(deckTitles(played)[0]).toBe("number-8")
    expect(problems(played)).toEqual([])
  })
})

describe("the draw pile that runs out", () => {
  it("is made again from the whole discard pile, shuffled, the lines staying where they are (p. 6, open point 18)", () => {
    // the rest of the box is nowhere: a table cut down to what the test needs
    const state = layout({ lines: { bob: ["number-5", "number-5"], cleo: ["number-9"] }, status: { bob: "busted" }, deck: [], discard: ["number-12", "number-11"], rest: "away" })
    const result = step(state, { type: "hit", playerId: "ana" })
    expect(kinds(result)).toEqual(["reshuffle", "draw"])
    expect([...lineTitles(result.state, "ana"), ...deckTitles(result.state)].sort()).toEqual(["number-11", "number-12"])
    expect(discardTitles(result.state)).toEqual([])
    expect(lineTitles(result.state, "bob")).toEqual(["number-5", "number-5"])
    expect(lineTitles(result.state, "cleo")).toEqual(["number-9"])
  })

  it("gives the cards it shuffles back new ids: no id a player saw face up is ever in the draw pile", () => {
    const state = layout({ deck: [], discard: ["number-12", "number-11", "number-10"], rest: "away" })
    const seen = [...state.discard]
    const after = hit(state, "ana")
    for (const id of [...after.deck, ...after.lines.flat()]) expect(seen).not.toContain(id)
    expect([...lineTitles(after, "ana"), ...deckTitles(after)].sort()).toEqual(["number-10", "number-11", "number-12"])
    expect(new Set(after.ids).size).toBe(108)
  })

  it("ends the round as if everybody still in had stayed when no card is left anywhere (cannot happen at 8 players)", () => {
    const state = layout({ lines: { bob: ["number-4"] }, deck: [], discard: [], rest: "away" })
    const result = step(state, { type: "hit", playerId: "ana" })
    expect(kinds(result)).toEqual(["end"])
    expect(result.state.rounds).toEqual([[0, 4, 0]])
  })
})

describe("the end of the game", () => {
  it("comes at the end of a round with a total at 200 or more: the most points win (p. 7)", () => {
    const state = allStay(layout({ lines: { ana: ["number-12"], bob: ["number-4"], cleo: ["number-3"] }, rounds: [[190, 195, 100]] }))
    expect(GAME.isOver(state)).toBe(true)
    // ana reached 202, bob 199: ana wins, though bob was ahead before the round
    expect(viewOf(state, null).results?.winners).toEqual(["ana"])
    expect(viewOf(state, null).phase).toEqual({ kind: "over" })
    expect(waiting(state)).toBeUndefined()
  })

  it("plays on, round after round, when the most points are tied (open point 19)", () => {
    const tied = allStay(layout({ lines: { ana: ["number-10"], bob: ["number-12"], cleo: ["number-1"] }, rounds: [[200, 198, 50]] }))
    expect(tied.rounds.at(-1)).toEqual([10, 12, 1])
    expect(GAME.isOver(tied)).toBe(false)
    expect(viewOf(tied, null).phase.kind).toBe("between")
  })

  it("is reached at the table's own score", () => {
    const state = allStay(layout({ lines: { ana: ["number-12"], bob: ["number-4"], cleo: ["number-3"] }, rounds: [[40, 0, 0]], options: { targetScore: 50 } }))
    expect(GAME.isOver(state)).toBe(true)
    expect(viewOf(state, null).results?.winners).toEqual(["ana"])
  })

  it("ranks the players, best total first, with the four lines of the end screen", () => {
    const state = allStay(layout({ lines: { ana: ["number-12"], bob: ["number-4"], cleo: ["number-4"] }, rounds: [[190, 30, 30]] }))
    const results = viewOf(state, null).results!
    expect(results.players.map((player) => [player.playerId, player.rank, player.total])).toEqual([
      ["ana", 1, 202],
      ["bob", 2, 34],
      ["cleo", 2, 34],
    ])
    expect(results.players[0]!.detail.map((line) => line.key)).toEqual(["rounds", "bestRound", "flip7", "busts"])
    expect(results.players[0]!.detail.find((line) => line.key === "bestRound")!.points).toBe(190)
  })
})
