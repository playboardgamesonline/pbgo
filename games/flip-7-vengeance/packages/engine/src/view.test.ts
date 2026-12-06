import { type CardFace, createRng } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { CARDS, CATALOGUE } from "./catalogue"
import { GAME } from "./game"
import { hit, layout, newState, playRandomly, players, randomAction, seedOf, stay, titleOf, viewOf } from "./test-utils"
import type { PlayerView, State } from "./types"

// What a viewer sees. Nothing is hidden but the draw pile: every card is turned face up as it is drawn (pp. 4–5), and the cards of a busted line
// and of the discard pile stay known to all (open point 20).

/** Every card a view shows, wherever it is. */
function facesIn(view: PlayerView): CardFace[] {
  const faces: CardFace[] = [...view.players.flatMap((player) => [...player.cards, ...player.held]), ...view.discard]
  if ("card" in view.phase) faces.push(view.phase.card)
  return faces
}

/** What the draw pile holds, worked out from what everybody sees: the box less the lines, the card held and the discard pile. */
function deckFromPublicCards(view: PlayerView): Record<string, number> {
  const left: Record<string, number> = Object.fromEntries(Object.keys(CARDS).map((face) => [face, CATALOGUE.filter((candidate) => candidate === face).length]))
  for (const { type } of facesIn(view)) left[type]! -= 1
  return left
}

/** Whether a number appears in a text as a whole number, whatever the field it sits in. */
const holdsNumber = (text: string, id: number) => new RegExp(`(^|[^0-9])${id}([^0-9]|$)`).test(text)

describe("the view of a table", () => {
  const state = layout({
    lines: { ana: ["number-4", "minus-2"], bob: ["number-9", "number-9"], cleo: ["number-6", "divide-2"] },
    status: { bob: "busted" },
    discard: ["number-12", "steal"],
    deck: ["number-1", "number-2"],
    rounds: [[10, 20, 30]],
  })

  it("lists the players in seat order with what is in front of them, what it is worth and their totals", () => {
    const view = viewOf(state, "ana")
    expect(view.players.map((player) => player.id)).toEqual(["ana", "bob", "cleo"])
    expect(view.players[0]!.cards.map((face) => face.type)).toEqual(["number-4", "minus-2"])
    expect(view.players.map((player) => [player.status, player.score, player.total])).toEqual([
      ["active", 2, 10],
      ["busted", 0, 20],
      ["active", 3, 30],
    ])
    expect(view.rounds).toEqual([[10, 20, 30]])
    expect(view.round).toBe(2)
    expect(view.dealer).toBe("cleo")
    expect(view.target).toBe(200)
    expect(view.options).toEqual({ targetScore: 200 })
    expect(view.phase).toEqual({ kind: "turn", player: "ana", canStay: true })
    expect(view.results).toBeNull()
  })

  it("shows a busted line with its faces: the board turns it face down, but each card was seen (open point 20)", () => {
    expect(viewOf(state, "cleo").players[1]!.cards.map((face) => face.type)).toEqual(["number-9", "number-9"])
  })

  it("carries the standings: each seat's total, once and in seat order, the same for every viewer", () => {
    const expected = [
      { playerId: "ana", score: 10 },
      { playerId: "bob", score: 20 },
      { playerId: "cleo", score: 30 },
    ]
    for (const viewer of ["ana", "bob", "cleo", null, "stranger"]) expect(viewOf(state, viewer).standings, String(viewer)).toEqual(expected)
  })

  it("keeps the standings equal to the totals of the players, at every step of whole games", () => {
    for (const seed of [1, 2, 3]) {
      for (const now of playRandomly(newState(4, seedOf(seed)), seed)) {
        const view = viewOf(now, null)
        expect(view.standings.map((standing) => standing.playerId)).toEqual(view.players.map((player) => player.id))
        expect(view.standings.map((standing) => standing.score)).toEqual(view.players.map((player) => player.total))
      }
    }
  })

  it("shows the discard pile whole, the top card first", () => {
    expect(viewOf(state, null).discard.map((face) => face.type)).toEqual(["number-12", "steal"])
  })

  it("gives each card the id it holds, and what it is", () => {
    for (const face of facesIn(viewOf(state, null))) expect(titleOf(state, face.id)).toBe(face.type)
  })

  it("tells the viewer who they are, and nothing else: a spectator and a stranger get the same view", () => {
    expect(viewOf(state, "ana").me).toBe("ana")
    expect(viewOf(state, null).me).toBeNull()
    expect(viewOf(state, "stranger").me).toBeNull()
    for (const viewer of ["bob", "cleo", null, "stranger"]) expect({ ...viewOf(state, viewer), me: null }).toEqual({ ...viewOf(state, "ana"), me: null })
  })

  it("does not share anything with the state: changing a view changes nothing", () => {
    const view = viewOf(state, "ana")
    const before = structuredClone(state)
    view.players[0]!.cards.length = 0
    view.rounds[0]![0] = 999
    view.discard.pop()
    view.options.targetScore = 1
    expect(state).toEqual(before)
  })

  it("is plain data: it survives JSON", () => {
    const view = viewOf(state, "ana")
    expect(JSON.parse(JSON.stringify(view))).toEqual(view)
  })
})

describe("the draw pile in a view", () => {
  it("shows its size and the faces it holds, in the order of the box, and never an id of its cards", () => {
    const state = newState(5, seedOf(8))
    const view = viewOf(state, "ana")
    expect(view.deck.size).toBe(state.deck.length)
    expect(view.deck.counts.map(({ type }) => type)).toEqual(Object.keys(CARDS))
    expect(view.deck.counts.reduce((sum, { count }) => sum + count, 0)).toBe(state.deck.length)
    const text = JSON.stringify(view)
    for (const id of state.deck) expect(holdsNumber(text, id), `the view holds the id ${id} of a card of the draw pile`).toBe(false)
  })

  it("holds exactly the faces that nobody sees: what the players could count themselves, at every move of a whole game", () => {
    const seed = seedOf(9)
    for (const state of playRandomly(newState(6, seed), seed)) {
      const view = viewOf(state, null)
      expect(Object.fromEntries(view.deck.counts.map(({ type, count }) => [type, count]))).toEqual(deckFromPublicCards(view))
    }
  })

  it("never shows a card of the draw pile in the lines of the log either, from the deal to the end of a game", () => {
    const seed = seedOf(10)
    const rng = createRng(seed)
    const opened = GAME.setupStep!({ players: players(5), options: {}, seed })
    const leaks = (events: unknown, deck: readonly number[]) => {
      const text = JSON.stringify(events)
      return deck.filter((id) => holdsNumber(text, id))
    }
    expect(leaks(opened.events, opened.state.deck)).toEqual([])
    let state: State = opened.state
    for (let i = 0; i < 3000 && !GAME.isOver(state); i++) {
      const result = step(state, randomAction(state, rng))
      expect(leaks(result.events, result.state.deck), `move ${i}`).toEqual([])
      state = result.state
    }
    expect(GAME.isOver(state)).toBe(true)
  })
})

describe("the phase of a view", () => {
  it("is the turn of a player, who can stay once they hold a card", () => {
    expect(viewOf(layout({}), null).phase).toEqual({ kind: "turn", player: "ana", canStay: false })
    expect(viewOf(layout({ lines: { ana: ["minus-2"] } }), null).phase).toEqual({ kind: "turn", player: "ana", canStay: true })
  })

  it("is the choice of a target, with the card held and who may get it", () => {
    const drawn = hit(layout({ deck: ["minus-4"] }), "ana")
    expect(viewOf(drawn, "bob").phase).toMatchObject({ kind: "target", player: "ana", card: { type: "minus-4" }, targets: ["ana", "bob", "cleo"] })
  })

  it("is the next Dealer between two rounds, and nothing once it is over", () => {
    const between = stay(stay(stay(layout({ lines: { ana: ["number-5"], bob: ["number-6"], cleo: ["number-7"] } }), "ana"), "bob"), "cleo")
    expect(viewOf(between, null).phase).toEqual({ kind: "between", dealer: "ana", clock: false })
    expect(viewOf(between, null).round).toBe(1)
    const over = stay(stay(stay(layout({ lines: { ana: ["number-12"], bob: ["number-6"], cleo: ["number-7"] }, rounds: [[190, 0, 0]] }), "ana"), "bob"), "cleo")
    expect(viewOf(over, null).phase).toEqual({ kind: "over" })
    expect(viewOf(over, null).results?.winners).toEqual(["ana"])
  })
})
