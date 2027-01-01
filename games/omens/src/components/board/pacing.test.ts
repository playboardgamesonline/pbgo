import { autoPlayFor, GAME, type OmensEvent, type PlayerView, type State, waitingPlayers } from "@omens/engine"
import { describe, expect, it } from "vitest"
import { PACE_SETTINGS, shownOf, shownTo, timelineOf } from "./pacing"
import { NO_CHOICE, stepOf } from "./turn"

const players = ["a", "b", "c", "d"].map((id) => ({ id, nickname: id }))

describe("the pace of a move", () => {
  it("keeps the table of a bout that is over until it has been read, then gives its cards back", () => {
    const bout: Extract<OmensEvent, { kind: "bout" }> = {
      kind: "bout",
      winner: "b",
      discarded: [{ player: "b", card: "winter", wins: true, by: [] }, { player: "c", card: "lie", wins: false, by: ["winter"] }],
      back: [{ player: "a", card: "life" }],
      starter: "b",
      pride: false,
    }
    const log = [
      { id: 1, v: 4, event: { kind: "play", by: "c", front: "c", card: "lie" } as OmensEvent },
      { id: 2, v: 4, event: bout as OmensEvent },
    ]
    const timeline = timelineOf(log as never, "a")
    expect(timeline.bout!.at).toBeGreaterThan(0)
    expect(timeline.settle).toBeGreaterThanOrEqual(timeline.bout!.until)
    const view = {
      me: { hand: [{ id: 7, type: "life" }, { id: 8, type: "hope" }] },
      players: [{ id: "a", cards: 2, front: null }, { id: "b", cards: 3, front: null }, { id: "c", cards: 3, front: null }],
      discard: [{ id: 1, type: "summer" }, { id: 2, type: "winter" }, { id: 3, type: "lie" }],
      phase: { kind: "between" },
      sharedScores: [{ score: 1 }, { score: 1 }],
      sheet: [{ team: 1 }, { team: 0 }],
    } as unknown as PlayerView
    const held = shownOf(view, bout, false)
    expect([...held.fronts.values()].sort()).toEqual(["lie", "life", "winter"])
    expect(held).toMatchObject({ hand: ["hope"], discard: ["summer"] })
    expect(held.counts.get("a")).toBe(1)
    expect(held.fates.size).toBe(0)
    expect(shownOf(view, bout, true).fates.get("b")?.wins).toBe(true)
    // the card of the team that has just won its first round turns once the bout has been read
    expect([...held.laurels]).toEqual([1])
    expect([...shownOf(view, null, false).laurels]).toEqual([0, 1])
    expect(shownOf(view, null, false)).toMatchObject({ hand: ["life", "hope"], discard: ["summer", "winter", "lie"] })
  })
})

describe("a card that changes hands", () => {
  const log = (event: OmensEvent) => [{ id: 1, v: 4, event }] as never
  const exchanged: OmensEvent = { kind: "exchanged", players: ["a", "b"], cards: ["life", "lie"] }

  it("is held up for who gets it, who sees the one they give go to the other player", () => {
    expect(shownTo(exchanged, "a")).toEqual({ card: "lie", by: "b", place: "hand", kept: true })
    const { travels, settled } = timelineOf(log(exchanged), "a")
    expect(travels).toEqual([{ from: "a", to: "b", home: "b", card: "life" }])
    expect(settled).toBe(PACE_SETTINGS.reveal)
  })

  it("crosses the table face down for the others", () => {
    const { travels } = timelineOf(log({ kind: "exchanged", players: ["a", "b"] }), "c")
    expect(travels).toEqual([
      { from: "a", to: "b", home: "b", card: null },
      { from: "b", to: "a", home: "a", card: null },
    ])
  })

  it("goes back to the player who only showed it", () => {
    const showed: OmensEvent = { kind: "showed", by: "b", to: "a", card: "lie" }
    expect(shownTo(showed, "a")).toMatchObject({ by: "b", kept: false })
    expect(timelineOf(log(showed), "a").settled).toBeCloseTo(PACE_SETTINGS.reveal + PACE_SETTINGS.back)
    expect(timelineOf(log({ kind: "showed", by: "b", to: "a" }), "c").travels).toEqual([{ from: "b", to: "a", home: "b", card: null }])
  })

  it("comes from in front of a player when it is taken by the Betrayal", () => {
    expect(shownTo({ kind: "betrayal", by: "a", from: "b", card: "lie" }, "a")).toEqual({ card: "lie", by: "b", place: "front", kept: true })
  })
})

describe("what the viewer can do", () => {
  it("is something for every player the game waits for, and nothing for the others, through whole games", () => {
    for (const seed of [3 * 2 ** 32 + 77, 11 * 2 ** 32 + 5]) {
      let state: State = GAME.setup({ players, options: {}, seed: seed })
      for (let i = 0; i < 400 && waitingPlayers(GAME, state).length > 0; i++) {
        const waited = waitingPlayers(GAME, state)
        for (const { id } of players) {
          const { kind } = stepOf(GAME.view(state, id), NO_CHOICE)
          // nobody deals while the clock of the break runs: the server deals when it ends
          if (GAME.view(state, id).phase.kind !== "between") expect(kind !== "none").toBe(waited.includes(id))
        }
        state = autoPlayFor(state, waited[0]!)
      }
    }
  })
})
