import { deepFreeze } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { c, deal, handOf, idOf, idsOf, kinds, layout, passTurn, playCards, playStep, problems, refusal, shorts, viewOf, waiting } from "./test-utils"
import type { State } from "./types"

// A turn (rulebook, p. 1): the first player of a round plays one card in the empty middle, or their whole hand when it is all of one number or one colour; then each
// player in turn plays a set on the set in the middle, as many cards or one more, of one number or one colour, worth more, and takes back one card of the set they
// played on; or passes, for that turn only.

/** The middle, the hands and the discard of a state, by short names: what a test compares. */
const table = (state: State) => ({ middle: shorts(state, state.middle), discard: shorts(state, state.discard), hands: state.seats.map((id) => handOf(state, id)) })

describe("starting a round (p. 1)", () => {
  it("is one card, face up in the empty middle, and nothing is taken back", () => {
    const state = layout({ hands: { ana: "r2 b5 g9" } })
    const led = playStep(state, "ana", "b5")
    expect(kinds(led)).toEqual(["lead"])
    expect(led.events[0]!.event).toEqual({ kind: "lead", by: "ana", cards: [{ id: idOf(state, c("b5")), type: "card-blue-5" }], value: 5 })
    expect(table(led.state).middle).toBe("b5")
    expect(handOf(led.state, "ana")).toBe("r2 g9")
    expect(waiting(led.state)).toEqual(["bob"])
  })

  it("may be any card of the hand", () => {
    const state = layout({ hands: { ana: "r2 b5 g9" } })
    for (const card of ["r2", "b5", "g9"]) expect(shorts(playCards(state, "ana", card), playCards(state, "ana", card).middle)).toBe(card)
  })

  it("is the whole hand at once when it is all of one colour: the deal ends at once, and the player scores nothing", () => {
    const state = layout({ hands: { ana: "r2 r5 r9", bob: "b1 b2", cleo: "g1 g2 g3 g4" } })
    const led = playStep(state, "ana", "r2 r5 r9")
    expect(kinds(led)).toEqual(["lead", "end"])
    expect(table(led.state).middle).toBe("r9 r5 r2")
    expect(led.state.scores).toEqual([[0, 2, 4]])
  })

  it("is the whole hand at once when it is all of one number", () => {
    const state = layout({ hands: { ana: "r7 b7 k7" } })
    expect(kinds(playStep(state, "ana", "r7 b7 k7"))).toEqual(["lead", "end"])
  })

  it("may still be one card when the whole hand could go: playing it all is a choice", () => {
    const state = layout({ hands: { ana: "r2 r5 r9" } })
    expect(kinds(playStep(state, "ana", "r9"))).toEqual(["lead"])
  })

  it("is never several cards that are not the whole hand, nor a whole hand of mixed numbers and colours", () => {
    const state = layout({ hands: { ana: "r2 r5 b5" } })
    expect(refusal(() => playCards(state, "ana", "r2 r5"))).toBe("LEAD_ONE_CARD")
    expect(refusal(() => playCards(state, "ana", "r5 b5"))).toBe("LEAD_ONE_CARD")
    expect(refusal(() => playCards(state, "ana", "r2 r5 b5"))).toBe("LEAD_ONE_CARD")
  })

  it("is the last card of a player who holds one: it empties the hand and ends the deal", () => {
    const state = layout({ hands: { ana: "g4", bob: "b1 b2", cleo: "k1" } })
    const led = playStep(state, "ana", "g4")
    expect(kinds(led)).toEqual(["lead", "end"])
    expect(led.state.scores).toEqual([[0, 2, 1]])
  })

  it("follows the same rule at the first play of a deal: nine cards of one colour may all go (the reading validated)", () => {
    const state = layout({ hands: { ana: "p1 p2 p3 p4 p5 p6 p7 p8 p9" }, size: 9 })
    const led = playStep(state, "ana", "p1 p2 p3 p4 p5 p6 p7 p8 p9")
    expect(kinds(led)).toEqual(["lead", "end"])
    expect(led.events[0]!.event).toMatchObject({ kind: "lead", value: 987654321 })
    expect(led.state.scores).toEqual([[0, 9, 9]])
  })

  it("cannot be a pass: the first player of a round plays", () => {
    expect(refusal(() => passTurn(layout(), "ana"))).toBe("CANNOT_PASS")
  })
})

describe("playing on the set in the middle (p. 1)", () => {
  /** Bob plays on the set `middle`, placed by Ana. */
  const onMiddle = (middle: string, hand: string) => layout({ hands: { ana: "k1", bob: hand, cleo: "k2" }, middle, turn: "bob" })

  it("takes as many cards as the set in the middle, or one more: on two cards, two or three, never one or four", () => {
    const state = onMiddle("p2 p3", "r9 b9 g9 k9 o4")
    expect(table(playCards(state, "bob", "r9 b9", "p3")).middle).toBe("b9 r9")
    expect(table(playCards(state, "bob", "r9 b9 g9", "p3")).middle).toBe("b9 g9 r9")
    expect(refusal(() => playCards(state, "bob", "r9"))).toBe("WRONG_COUNT")
    expect(refusal(() => playCards(state, "bob", "r9 b9 g9 k9", "p3"))).toBe("WRONG_COUNT")
  })

  it("takes several cards of one number or of one colour, whatever the set in the middle is", () => {
    expect(table(playCards(onMiddle("p2 p3", "r8 b8 o1"), "bob", "r8 b8", "p3")).middle).toBe("b8 r8")
    expect(table(playCards(onMiddle("k3 o3", "r2 r8 o1"), "bob", "r2 r8", "k3")).middle).toBe("r8 r2")
  })

  it("refuses several cards of different numbers and different colours", () => {
    expect(refusal(() => playCards(onMiddle("p2 p3", "r2 b8 o1"), "bob", "r2 b8", "p3"))).toBe("NOT_A_SET")
  })

  it("takes a value strictly higher: on a 3, a 4 or more; an equal value does not beat it", () => {
    const state = onMiddle("k3", "r4 b3 g2")
    expect(table(playCards(state, "bob", "r4")).middle).toBe("r4")
    expect(refusal(() => playCards(state, "bob", "b3"))).toBe("TOO_LOW")
    expect(refusal(() => playCards(state, "bob", "g2"))).toBe("TOO_LOW")
  })

  it("on 82, takes a pair worth 83 or more, and any three cards", () => {
    expect(table(playCards(onMiddle("r2 r8", "b3 b8 o1"), "bob", "b3 b8", "r8")).middle).toBe("b8 b3")
    expect(refusal(() => playCards(onMiddle("r2 r8", "g2 g8 o1"), "bob", "g2 g8", "r8"))).toBe("TOO_LOW")
    expect(table(playCards(onMiddle("r2 r8", "g1 g2 g3 o1"), "bob", "g1 g2 g3", "r8")).middle).toBe("g3 g2 g1")
  })

  it("lays the set in the middle highest number first, the way its value reads, and says what it beat", () => {
    const played = playStep(onMiddle("k3 o3", "b2 b4 b9 o1"), "bob", "b4 b2 b9", "o3")
    expect(table(played.state).middle).toBe("b9 b4 b2")
    expect(played.events[0]!.event).toMatchObject({ kind: "play", by: "bob", value: 942, over: 33, picked: "card-orange-3" })
  })

  it("passes the turn to the player on the left", () => {
    expect(waiting(playCards(onMiddle("k3", "r4 b3"), "bob", "r4"))).toEqual(["cleo"])
  })
})

describe("taking a card back (p. 1)", () => {
  it("takes the only card of a set of one, with no need to name it, and adds it to the hand", () => {
    const state = layout({ hands: { bob: "r4 b3" }, middle: "k3", turn: "bob" })
    const played = playStep(state, "bob", "r4")
    expect(handOf(played.state, "bob")).toBe("b3 k3")
    expect(played.events[0]!.event).toMatchObject({ picked: "card-black-3" })
    expect(table(played.state).discard).toBe("")
    expect(handOf(playCards(state, "bob", "r4", "k3"), "bob")).toBe("b3 k3")
  })

  it("takes the card the player names of a set of several, and discards the rest of it", () => {
    const state = layout({ hands: { bob: "r9 b9 o1" }, middle: "p2 p3", turn: "bob" })
    const played = playCards(state, "bob", "r9 b9", "p2")
    expect(handOf(played, "bob")).toBe("o1 p2")
    expect(table(played).discard).toBe("p3")
    expect(handOf(playCards(state, "bob", "r9 b9", "p3"), "bob")).toBe("o1 p3")
  })

  it("must name the card when the set has several, one of that set and never a card just played", () => {
    const state = layout({ hands: { bob: "r9 b9 o1" }, middle: "p2 p3", turn: "bob" })
    expect(refusal(() => playCards(state, "bob", "r9 b9"))).toBe("INVALID_CHOICE")
    expect(refusal(() => playCards(state, "bob", "r9 b9", "r9"))).toBe("INVALID_CHOICE")
    expect(refusal(() => playCards(state, "bob", "r9 b9", "o1"))).toBe("INVALID_CHOICE")
    expect(refusal(() => step(state, { type: "play", playerId: "bob", cards: idsOf(state, "r9 b9"), pick: "p2" as never }))).toBe("INVALID_CHOICE")
  })

  it("takes nothing back when the play empties the hand: the deal ends at once", () => {
    const state = layout({ hands: { ana: "k1 k2", bob: "r9 b9", cleo: "g1" }, middle: "p2 p3", turn: "bob" })
    const played = playStep(state, "bob", "r9 b9")
    expect(kinds(played)).toEqual(["play", "end"])
    expect(played.events[0]!.event).toMatchObject({ picked: null })
    expect(handOf(played.state, "bob")).toBe("")
    expect(played.state.scores).toEqual([[2, 0, 1]])
    expect(refusal(() => playCards(state, "bob", "r9 b9", "p2"))).toBe("INVALID_CHOICE")
  })

  it("takes nothing back on a lead, and refuses a card named then", () => {
    const state = layout({ hands: { ana: "r2 b5" }, discard: "k1" })
    expect(refusal(() => step(state, { type: "play", playerId: "ana", cards: idsOf(state, "r2"), pick: idOf(state, c("k1")) }))).toBe("INVALID_CHOICE")
  })

  it("is seen by everybody as it leaves the middle, named by its key, then hidden in the hand like the others (the reading validated)", () => {
    const state = layout({ hands: { bob: "r4 b3" }, middle: "k3", turn: "bob" })
    const played = playStep(state, "bob", "r4")
    expect(played.events.every((entry) => entry.to === undefined)).toBe(true)
    expect(JSON.stringify(played.events)).not.toContain(String(idOf(state, c("k3"))))
    expect(viewOf(played.state, "cleo").players[1]!.cards).toBe(2)
    expect(JSON.stringify(viewOf(played.state, "cleo"))).not.toContain("card-black-3")
    expect(viewOf(played.state, "bob").me!.hand.map((face) => face.type)).toEqual(["card-blue-3", "card-black-3"])
  })
})

describe("passing (p. 1)", () => {
  it("plays nothing and passes the turn to the player on the left, whether or not the player could play", () => {
    // Bob holds a 9, which beats the 3, and passes all the same
    const state = layout({ hands: { bob: "r9 b2" }, middle: "k3", turn: "bob" })
    const passed = step(state, { type: "pass", playerId: "bob" })
    expect(kinds(passed)).toEqual(["pass"])
    expect(passed.events[0]!.event).toEqual({ kind: "pass", by: "bob" })
    expect(waiting(passed.state)).toEqual(["cleo"])
    expect(table(passed.state)).toEqual(table(state))
    expect(passed.state.passes).toBe(1)
  })

  it("is for that turn only: a player who passed may play on a later turn of the same round", () => {
    let state = layout({ players: 4, hands: { ana: "k1 k5", bob: "b9 b1", cleo: "g3 g4", dan: "o7 o8" } })
    state = playCards(state, "ana", "k1")
    state = passTurn(state, "bob")
    state = playCards(state, "cleo", "g3")
    state = playCards(state, "dan", "o7")
    state = passTurn(state, "ana")
    // Bob passed on the 1 and plays on the 7
    state = playCards(state, "bob", "b9")
    expect(shorts(state, state.middle)).toBe("b9")
    expect(problems(state, { rigged: true })).toEqual([])
  })
})

describe("what an action must be", () => {
  const state = layout({ hands: { ana: "r2 b5 g9" } })

  it("a play names a list of different cards of the hand", () => {
    expect(refusal(() => step(state, { type: "play", playerId: "ana" } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => step(state, { type: "play", playerId: "ana", cards: [] }))).toBe("INVALID_ACTION")
    expect(refusal(() => step(state, { type: "play", playerId: "ana", cards: idOf(state, c("r2")) as never }))).toBe("INVALID_ACTION")
    expect(refusal(() => step(state, { type: "play", playerId: "ana", cards: ["r2" as never] }))).toBe("INVALID_ACTION")
    expect(refusal(() => step(state, { type: "play", playerId: "ana", cards: [1.5] }))).toBe("INVALID_ACTION")
    expect(refusal(() => step(state, { type: "play", playerId: "ana", cards: [idOf(state, c("r2")), idOf(state, c("r2"))] }))).toBe("INVALID_ACTION")
    expect(refusal(() => step(state, { type: "play", playerId: "ana", cards: [idOf(state, c("k8"))] }))).toBe("UNKNOWN_CARD")
    expect(refusal(() => step(state, { type: "play", playerId: "ana", cards: [123] }))).toBe("UNKNOWN_CARD")
  })

  it("comes from the player of the turn, and is one of the game's", () => {
    expect(refusal(() => step(state, { type: "play", playerId: "bob", cards: [state.hands[1]![0]!] }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => step(state, { type: "pass", playerId: "stranger" }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => step(state, { type: "nope", playerId: "ana" } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => step(state, { playerId: "ana" } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => step(state, null as never))).toBe("INVALID_ACTION")
  })

  it("is the right one for the moment: no deal in the middle of a deal, no play or pass between two deals", () => {
    expect(refusal(() => deal(state, "ana"))).toBe("INVALID_PHASE")
    const between = layout({ hands: { ana: "", bob: "b1", cleo: "g1 g2" }, middle: "r9", turn: "bob", starter: "ana", scores: [[0, 1, 2]] })
    expect(refusal(() => playCards(between, "bob", "b1"))).toBe("INVALID_PHASE")
    expect(refusal(() => passTurn(between, "bob"))).toBe("INVALID_PHASE")
  })

  it("is refused to everybody once the game is over", () => {
    const over = layout({ hands: { ana: "", bob: "b1", cleo: "g1 g2" }, middle: "r9", turn: "bob", starter: "ana", scores: [[0, 9, 9], [0, 9, 9]] })
    expect(refusal(() => deal(over, "bob"))).toBe("GAME_OVER")
    expect(refusal(() => passTurn(over, "ana"))).toBe("GAME_OVER")
  })

  it("leaves the state as it was when it is refused, and never writes to the state it is given", () => {
    const frozen = deepFreeze(layout({ hands: { bob: "r9 b9 o1" }, middle: "p2 p3", turn: "bob" }))
    const before = JSON.stringify(frozen)
    expect(refusal(() => playCards(frozen, "bob", "r9 b9"))).toBe("INVALID_CHOICE")
    expect(refusal(() => playCards(frozen, "bob", "r9 o1", "p2"))).toBe("NOT_A_SET")
    expect(() => playCards(frozen, "bob", "r9 b9", "p2")).not.toThrow()
    expect(() => passTurn(frozen, "bob")).not.toThrow()
    expect(JSON.stringify(frozen)).toBe(before)
  })
})
