import { autoPlayFor, type CardKey, type Face, GAME, type Moves, type PlayerView, waitingPlayers } from "@dnup/engine"
import { describe, expect, it } from "vitest"
import { handOrder, inactiveValue, NO_PICK, offerOf, pressCard, pressPlay, pressSet, stepOf, validPick } from "./turn"

/** A card as a view shows it: its id, its key, its way up and the value that gives it */
const face = (id: number, type: CardKey, turned = false): Face => {
  const [top, bottom] = type.split("-").map(Number) as [number, number]
  return { id, type, turned, value: turned ? bottom : top }
}

/** A viewer, "me", with three opponents round the table, on their turn, with what the engine would offer them */
function viewOf(hand: Face[], moves: Moves, phase: PlayerView["phase"] = { kind: "turn", player: "me", area: 0 }): PlayerView {
  return {
    options: {},
    me: { id: "me", hand, moves: phase.kind === "turn" && phase.player === "me" ? moves : null },
    players: ["me", "ben", "cleo"].map((id) => ({ id, hand: id === "me" ? hand.length : 8, sets: [[]], won: 0, finished: null })),
    standings: [],
    discard: 0,
    round: 1,
    areas: 1,
    target: 4,
    phase,
    results: null,
  }
}

const HAND = [face(1, "3-4"), face(2, "3-5"), face(3, "2-5", true), face(4, "7-6"), face(5, "1-9")]
const MOVES: Moves = { play: [{ value: 3, sizes: [1, 2] }, { value: 5, sizes: [1] }], add: [{ target: "ben", area: 0, cards: [4] }], take: [{ target: "ben", area: 0 }, { target: "cleo", area: 0 }] }

describe("what the viewer picks in their hand", () => {
  it("offers the cards of a value that can be played and the cards that can be added, and nothing else", () => {
    const step = stepOf(viewOf(HAND, MOVES), NO_PICK)
    expect(step.kind).toBe("turn")
    if (step.kind !== "turn") return
    expect([...step.pickable].sort()).toEqual([1, 2, 3, 4])
  })

  it("adds a card of the value picked, starts again with a card of another value, and puts back a card pressed twice", () => {
    const view = viewOf(HAND, MOVES)
    const one = pressCard(view, NO_PICK, HAND[0]!)
    expect(one).toEqual([1])
    const two = pressCard(view, one, HAND[1]!)
    expect(two).toEqual([1, 2])
    expect(pressCard(view, two, HAND[2]!)).toEqual([3])
    expect(pressCard(view, two, HAND[0]!)).toEqual([2])
  })

  it("picks nothing that the view does not offer", () => {
    const view = viewOf(HAND, MOVES)
    expect(pressCard(view, NO_PICK, HAND[4]!)).toEqual(NO_PICK)
    expect(pressCard(viewOf(HAND, MOVES, { kind: "turn", player: "ben", area: 0 }), NO_PICK, HAND[0]!)).toEqual(NO_PICK)
  })

  it("drops a pick that no longer fits the view: a card gone from the hand, a turn that passed", () => {
    expect(validPick(viewOf(HAND.slice(1), MOVES), [1])).toEqual(NO_PICK)
    expect(validPick(viewOf(HAND, MOVES, { kind: "turn", player: "ben", area: 0 }), [1])).toEqual(NO_PICK)
    const pick = [1, 2]
    expect(validPick(viewOf(HAND, MOVES), pick)).toBe(pick)
  })
})

describe("what the viewer may do with what they picked", () => {
  it("plays the cards picked once they make a set of a size the table takes (A), and not before", () => {
    const view = viewOf(HAND, MOVES)
    expect(pressPlay(stepOf(view, NO_PICK), NO_PICK)).toBeNull()
    expect(pressPlay(stepOf(view, [1]), [1])).toEqual({ type: "play", cards: [1] })
    expect(pressPlay(stepOf(view, [1, 2]), [1, 2])).toEqual({ type: "play", cards: [1, 2] })
    // a 5 can be played alone, but the 7/6 cannot be played at all (it can only be added)
    expect(pressPlay(stepOf(view, [3]), [3])).toEqual({ type: "play", cards: [3] })
    expect(pressPlay(stepOf(view, [4]), [4])).toBeNull()
  })

  it("adds the one card picked to a set that takes it (B), and takes the others (C)", () => {
    const view = viewOf(HAND, MOVES)
    const step = stepOf(view, [4])
    expect(offerOf(step, { target: "ben", area: 0 })).toBe("add")
    expect(offerOf(step, { target: "cleo", area: 0 })).toBe("take")
    expect(pressSet(step, [4], { target: "ben", area: 0 })).toEqual({ type: "add", card: 4, target: "ben", area: 0 })
    expect(pressSet(step, [4], { target: "cleo", area: 0 })).toEqual({ type: "take", target: "cleo", area: 0 })
  })

  it("takes a set when nothing is picked, or more than one card (C)", () => {
    const view = viewOf(HAND, MOVES)
    for (const pick of [NO_PICK, [1, 2]]) expect(pressSet(stepOf(view, pick), pick, { target: "ben", area: 0 })).toEqual({ type: "take", target: "ben", area: 0 })
  })

  it("offers nothing when it is not the viewer's turn, and the pad that deals to the winner of a round", () => {
    const theirs = stepOf(viewOf(HAND, MOVES, { kind: "turn", player: "ben", area: 0 }), NO_PICK)
    expect(theirs).toEqual({ kind: "none" })
    expect(offerOf(theirs, { target: "ben", area: 0 })).toBe("none")
    expect(stepOf(viewOf(HAND, MOVES, { kind: "between", dealer: "me", finishers: ["me", "ben"], clock: false }), NO_PICK)).toEqual({ kind: "deal" })
    expect(stepOf(viewOf(HAND, MOVES, { kind: "between", dealer: "ben", finishers: ["ben", "me"], clock: false }), NO_PICK)).toEqual({ kind: "none" })
  })
})

describe("the hand held by the board", () => {
  it("lies by active value, the lowest on the left, then by the other value, the same on every render (p. 1: rearranged as the player wishes)", () => {
    expect(handOrder(HAND).map((card) => card.id)).toEqual([5, 1, 2, 3, 4])
    expect(handOrder([...HAND].reverse())).toEqual(handOrder(HAND))
  })

  it("reads the value at the bottom of a card as it is held: the other number of its face", () => {
    expect(inactiveValue(face(1, "3-4"))).toBe(4)
    expect(inactiveValue(face(1, "3-4", true))).toBe(3)
    expect(inactiveValue(face(1, "1-5-star", true))).toBe(1)
  })
})

describe("on a table the engine deals", () => {
  it("offers only what the engine accepts: every set it lets the viewer pick and play, every set it lets them take", () => {
    const players = ["a", "b", "c"].map((id) => ({ id, nickname: id.toUpperCase() }))
    let state = GAME.setup({ players, options: {}, seed: 7 })
    for (let turn = 0; turn < 12; turn++) {
      const [waiting] = waitingPlayers(GAME, state)
      if (!waiting) break
      const view = GAME.view(state, waiting)
      const step = stepOf(view, NO_PICK)
      if (step.kind === "turn") {
        for (const option of view.me!.moves!.play) {
          const cards = view.me!.hand.filter((card) => card.value === option.value).slice(0, Math.max(...option.sizes))
          const pick = cards.reduce((now, card) => pressCard(view, now, card), NO_PICK as readonly number[])
          const action = pressPlay(stepOf(view, pick), pick)
          expect(action).not.toBeNull()
          expect(() => GAME.apply(state, { ...action!, playerId: waiting } as Parameters<typeof GAME.apply>[1])).not.toThrow()
        }
        for (const set of step.takes) expect(() => GAME.apply(state, { ...pressSet(step, NO_PICK, set)!, playerId: waiting } as Parameters<typeof GAME.apply>[1])).not.toThrow()
      }
      state = autoPlayFor(state, waiting)
    }
  })
})
