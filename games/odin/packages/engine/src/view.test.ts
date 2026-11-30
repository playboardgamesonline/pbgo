import { describe, expect, it } from "vitest"
import { layout, newState, passTurn, playCards, playRandomly, seedOf, viewOf } from "./test-utils"
import type { PlayerView, State } from "./types"

// Who sees what (rulebook, p. 1, and the readings validated with the spec): each player sees their own hand and no other; the set in the middle is face up; the cards
// set aside are seen by nobody; the discard is face down, counted; the colours out at two players, the points and who passed are public.

/** Every number a view holds, wherever it is: an id is a number, and a hidden one must be in none of them. */
function numbersIn(view: PlayerView): number[] {
  const found: number[] = []
  const walk = (value: unknown) => {
    if (typeof value === "number") found.push(value)
    else if (Array.isArray(value)) value.forEach(walk)
    else if (value !== null && typeof value === "object") Object.values(value).forEach(walk)
  }
  walk(view)
  return found
}

const viewers = (state: State): (string | null)[] => [...state.seats, "stranger", null]

/** What a viewer must not be shown: the cards set aside, every hand but their own, and the cards of the discard (face down: nobody looks through them). */
function hiddenFrom(state: State, viewer: string | null): number[] {
  return [...state.aside, ...state.discard, ...state.hands.filter((_, seat) => state.seats[seat] !== viewer).flat()]
}

describe("what a viewer is shown", () => {
  it("never the id of a card set aside, discarded or in another player's hand, whoever looks (a stranger and a spectator included)", () => {
    for (const seed of [1, 2, 3]) {
      for (const n of [2, 3, 6]) {
        for (const state of playRandomly(newState(n, seedOf(seed)), seed).filter((_, i) => i % 7 === 0)) {
          for (const viewer of viewers(state)) {
            const mentioned = new Set(numbersIn(viewOf(state, viewer)))
            for (const id of hiddenFrom(state, viewer)) expect(mentioned.has(id), `${n} players, ${viewer} sees ${id}`).toBe(false)
          }
        }
      }
    }
    // nine whole games played and every view of them read: about 5 s on a busy CI runner, past vitest's default of 5 s
  }, 60_000)

  it("shows a player their own hand face up, and every hand as a count (p. 1)", () => {
    const state = layout({ hands: { ana: "r2 b5 g9", bob: "k1 k2", cleo: "o7" } })
    const view = viewOf(state, "ana")
    expect(view.me!.hand.map((face) => face.type)).toEqual(["card-red-2", "card-blue-5", "card-green-9"])
    expect(view.players.map((player) => player.cards)).toEqual([3, 2, 1])
    expect(JSON.stringify(view.players)).not.toContain("card-")
    expect(viewOf(state, "bob").me!.hand.map((face) => face.type)).toEqual(["card-black-1", "card-black-2"])
  })

  it("gives a spectator and a stranger no hand and the same view of everything else", () => {
    const state = layout({ middle: "r5", turn: "bob" })
    expect(viewOf(state, null).me).toBeNull()
    expect(viewOf(state, "stranger").me).toBeNull()
    const { me: _mine, ...rest } = viewOf(state, "ana")
    const { me: _none, ...spectator } = viewOf(state, null)
    expect(spectator).toEqual(rest)
  })

  it("shows the set in the middle face up to everybody, highest number first, with its value and who placed it (p. 1)", () => {
    const state = layout({ middle: "r2 r8", turn: "bob" })
    for (const viewer of viewers(state)) {
      const middle = viewOf(state, viewer).middle!
      expect(middle.cards.map((face) => face.type), String(viewer)).toEqual(["card-red-8", "card-red-2"])
      expect(middle.value).toBe(82)
      expect(middle.by).toBe("ana")
    }
    expect(viewOf(layout(), "ana").middle).toBeNull()
  })

  it("counts the cards set aside and the discard, and shows none of them", () => {
    const state = layout({ hands: { ana: "r1 r2", bob: "b1 b2", cleo: "g1 g2" }, discard: "k1 k2 k3" })
    const view = viewOf(state, "ana")
    expect(view.discard).toBe(3)
    expect(view.aside).toBe(54 - 6 - 3)
  })

  it("says who passed since the set in the middle was placed, to everybody", () => {
    const placed = playCards(layout({ players: 4, hands: { ana: "r5 r1", bob: "b1 b2", cleo: "g1 g2", dan: "k8 k9" } }), "ana", "r5")
    const once = passTurn(placed, "bob")
    expect(viewOf(once, null).players.map((player) => player.passed)).toEqual([false, true, false, false])
    const twice = passTurn(once, "cleo")
    expect(viewOf(twice, "dan").players.map((player) => player.passed)).toEqual([false, true, true, false])
    expect(viewOf(twice, "dan").phase).toEqual({ kind: "follow", player: "dan", passes: 2 })
    // a play clears the passes
    const played = playCards(twice, "dan", "k9")
    expect(viewOf(played, null).players.every((player) => !player.passed)).toBe(true)
  })

  it("says whose turn it is and what they do: lead, play on the middle, deal, or nothing once it is over", () => {
    expect(viewOf(layout(), null).phase).toEqual({ kind: "lead", player: "ana" })
    expect(viewOf(layout({ middle: "r5", turn: "bob" }), null).phase).toEqual({ kind: "follow", player: "bob", passes: 0 })
    const between = layout({ hands: { ana: "", bob: "b1", cleo: "g1 g2" }, middle: "r9", turn: "bob", starter: "ana", scores: [[0, 1, 2]] })
    expect(viewOf(between, null).phase).toEqual({ kind: "between", ended: "ana", next: "bob" })
    const over = layout({ hands: { ana: "", bob: "b1", cleo: "g1 g2" }, middle: "r9", turn: "bob", starter: "ana", scores: [[0, 9, 9], [0, 9, 9]] })
    expect(viewOf(over, null).phase).toEqual({ kind: "over" })
  })

  it("tells the player of the turn whether they can play and whether they may lead their whole hand", () => {
    expect(viewOf(layout({ hands: { ana: "r2 b5" } }), "ana").me).toMatchObject({ canPlay: true, wholeHand: false })
    expect(viewOf(layout({ hands: { ana: "r2 r5 r7" } }), "ana").me).toMatchObject({ canPlay: true, wholeHand: true })
    expect(viewOf(layout({ hands: { bob: "r2 b5" }, middle: "k9", turn: "bob" }), "bob").me).toMatchObject({ canPlay: false, wholeHand: false })
    expect(viewOf(layout({ hands: { bob: "r2 b9" }, middle: "k8", turn: "bob" }), "bob").me).toMatchObject({ canPlay: true, wholeHand: false })
    // not their turn: nothing to do
    expect(viewOf(layout({ hands: { ana: "r2 r5 r7" } }), "bob").me).toMatchObject({ canPlay: false, wholeHand: false })
  })

  it("gives the points to everybody: the totals as standings, and every finished deal", () => {
    const state = layout({ scores: [[0, 3, 6], [2, 0, 1]] })
    for (const viewer of viewers(state)) {
      const view = viewOf(state, viewer)
      expect(view.standings).toEqual([
        { playerId: "ana", score: 2 },
        { playerId: "bob", score: 3 },
        { playerId: "cleo", score: 7 },
      ])
      expect(view.players.map((player) => player.total)).toEqual([2, 3, 7])
      expect(view.scores).toEqual([
        [0, 3, 6],
        [2, 0, 1],
      ])
      expect(view.deal).toBe(3)
      expect(view.target).toBe(15)
    }
  })

  it("names the colours out of the game at two players, and none at a larger table", () => {
    expect(viewOf(layout({ players: 2, out: ["blue", "red"] }), null).out).toEqual(["blue", "red"])
    expect(viewOf(layout({ players: 3 }), null).out).toEqual([])
  })

  it("shows no hand at the end of a deal: the points are the counts", () => {
    const state = layout({ hands: { ana: "r5", bob: "b1 b2", cleo: "g1" }, middle: "k4" })
    const ended = playCards(state, "ana", "r5")
    for (const viewer of ["bob", null]) expect(JSON.stringify(viewOf(ended, viewer).players)).not.toContain("card-")
    expect(viewOf(ended, null).players.map((player) => player.cards)).toEqual([0, 2, 1])
  })
})
