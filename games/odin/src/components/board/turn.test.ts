import { canLeadWhole, type CardKey, type Face, legalPlays, type PlayerView, setValue } from "@odin/engine"
import { describe, expect, it } from "vitest"
import { MISSING_CATALOG } from "../../lib/catalog"
import { cardName, handState, NO_CHOICE, playsOf, pressHand, pressMiddle, promptOf, stepOf, validChoice } from "./turn"

// What the viewer does with the mouse, on views written by hand: the hand, the set in the middle and whose turn it is (rulebook, p. 1). The engine's own functions say what a play is (`legalPlays`, `playRefusal`), the board offers only those.

/** A card by its short name, the red 3 as `r3`, with an id of its own (the number of the card in the deck, as an opaque id would be) */
const COLORS = { k: "black", b: "blue", g: "green", o: "orange", p: "pink", r: "red" } as const
const face = (name: string): Face => {
  const color = COLORS[name[0] as keyof typeof COLORS]
  const number = Number(name.slice(1))
  return { id: 1000 + Object.keys(COLORS).indexOf(name[0]!) * 10 + number, type: `card-${color}-${number}` as CardKey }
}
const faces = (names: string) => names.split(" ").filter(Boolean).map(face)
const ids = (names: string) => faces(names).map((card) => card.id)

/** A view of a table of two, `me` against `ben`, with the viewer's hand and the set in the middle; the turn is the viewer's unless said otherwise */
function viewOf({ hand, middle = "", turn = "me", phase }: { hand: string; middle?: string; turn?: string; phase?: PlayerView["phase"] }): PlayerView {
  const mine = faces(hand)
  const set = faces(middle)
  const keys = mine.map((card) => card.type)
  const onTurn = turn === "me" && !phase
  return {
    options: {},
    me: { id: "me", hand: mine, canPlay: onTurn && legalPlays(keys, set.map((card) => card.type)).length > 0, wholeHand: onTurn && set.length === 0 && canLeadWhole(keys) },
    players: [
      { id: "me", cards: mine.length, passed: false, total: 0 },
      { id: "ben", cards: 9, passed: false, total: 0 },
    ],
    standings: [],
    middle: set.length ? { cards: set, value: setValue(set.map((card) => card.type)), by: "ben" } : null,
    deal: 1,
    starter: "ben",
    target: 15,
    out: [],
    aside: 18,
    discard: 0,
    scores: [],
    phase: phase ?? (set.length ? { kind: "follow", player: turn, passes: 0 } : { kind: "lead", player: turn }),
    results: null,
  }
}

const choose = (names: string) => ({ cards: ids(names) })
const words = MISSING_CATALOG.words

describe("what the board offers", () => {
  it("is nothing for a spectator, and nothing off the viewer's turn", () => {
    expect(stepOf({ ...viewOf({ hand: "r3" }), me: null }, NO_CHOICE)).toEqual({ kind: "none" })
    expect(stepOf(viewOf({ hand: "r3 b4", middle: "g2", turn: "ben" }), NO_CHOICE)).toEqual({ kind: "none" })
  })

  it("is the Deal button between two hands for the player who deals the next one, and nothing for the others", () => {
    expect(stepOf(viewOf({ hand: "r3", phase: { kind: "between", ended: "ben", next: "me" } }), NO_CHOICE)).toEqual({ kind: "deal" })
    expect(stepOf(viewOf({ hand: "r3", phase: { kind: "between", ended: "me", next: "ben" } }), NO_CHOICE)).toEqual({ kind: "none" })
  })

  it("is a lead in the empty middle, with the whole hand when it is all of one colour or one number (p. 1)", () => {
    expect(stepOf(viewOf({ hand: "r3 b4 g9" }), NO_CHOICE)).toMatchObject({ kind: "lead", whole: false, play: null })
    expect(stepOf(viewOf({ hand: "r3 r4 r9" }), NO_CHOICE)).toMatchObject({ kind: "lead", whole: true })
    expect(stepOf(viewOf({ hand: "r5 b5 g5" }), NO_CHOICE)).toMatchObject({ kind: "lead", whole: true })
  })

  it("is a play on the set in the middle, which says when nothing the viewer holds beats it", () => {
    expect(stepOf(viewOf({ hand: "r3 b9", middle: "g5" }), NO_CHOICE)).toMatchObject({ kind: "follow", canPlay: true, play: null })
    expect(stepOf(viewOf({ hand: "r3 b2", middle: "g5" }), NO_CHOICE)).toMatchObject({ kind: "follow", canPlay: false })
  })
})

describe("picking the cards of the hand", () => {
  it("picks one card on a lead, and a press on another starts again with it: one card leads a round (p. 1)", () => {
    const view = viewOf({ hand: "r3 b4 g9" })
    expect(pressHand(view, NO_CHOICE, face("b4"))).toEqual({ kind: "choose", choice: choose("b4") })
    expect(pressHand(view, choose("b4"), face("g9"))).toEqual({ kind: "choose", choice: choose("g9") })
    expect(pressHand(view, choose("b4"), face("b4"))).toEqual({ kind: "choose", choice: NO_CHOICE })
  })

  it("picks the cards one by one toward the whole hand when it is all of one colour: one card, or all of them (p. 1)", () => {
    const view = viewOf({ hand: "r3 r4 r9" })
    expect(pressHand(view, choose("r3"), face("r9"))).toEqual({ kind: "choose", choice: choose("r3 r9") })
    expect(stepOf(view, choose("r3 r9"))).toMatchObject({ kind: "lead", play: null, refusal: "LEAD_ONE_CARD" })
    expect(stepOf(view, choose("r3 r9 r4"))).toMatchObject({ kind: "lead", play: { value: 943, empties: true }, refusal: null })
    expect(stepOf(view, choose("r4"))).toMatchObject({ kind: "lead", play: { cards: ids("r4"), value: 4, empties: false } })
  })

  it("on a set, only grows into a play: as many cards or one more, of one number or one colour, worth more (p. 1)", () => {
    // on 82, the blue 9 and 3 make 93 and the two 4s 44 (too low alone, but not part of anything)
    const view = viewOf({ hand: "b9 b3 r4 g4 k1", middle: "p8 p2" })
    const plays = playsOf(view)
    expect(plays.length).toBeGreaterThan(0)
    expect(pressHand(view, choose("b9"), face("b3"))).toEqual({ kind: "choose", choice: choose("b9 b3") })
    // the black 1 is part of no play: it cannot be pressed, and stands dark
    expect(pressHand(view, NO_CHOICE, face("k1"))).toBeNull()
    expect(handState(view, NO_CHOICE, face("k1"))).toBe("disabled")
    // the red 4 does not join the blue 9 (neither one number nor one colour), so it starts the choice again, if it is part of a play of its own (r4 g4 is 44, lower than 82: none)
    expect(pressHand(view, choose("b9"), face("r4"))).toBeNull()
  })

  it("says why the cards picked are not a play yet: too few, or not worth enough", () => {
    const view = viewOf({ hand: "b9 b3 b2 r9", middle: "p8 p2" })
    expect(stepOf(view, choose("b9"))).toMatchObject({ kind: "follow", play: null, refusal: "WRONG_COUNT" })
    expect(stepOf(view, choose("b9 b3"))).toMatchObject({ kind: "follow", play: { value: 93 }, refusal: null })
    // three blue cards: 932, one more card than the set, worth more
    expect(stepOf(view, choose("b9 b3 b2"))).toMatchObject({ play: { value: 932 } })
  })

  it("shows each card of the hand in its state: nothing off the viewer's turn or while a move is sent, picked, can be picked, or dark", () => {
    const view = viewOf({ hand: "b9 b3 k1", middle: "p8 p2" })
    expect(handState(view, choose("b9"), face("b9"))).toBe("selected")
    expect(handState(view, choose("b9"), face("b3"))).toBe("interactive")
    expect(handState(view, NO_CHOICE, face("k1"))).toBe("disabled")
    expect(handState(view, NO_CHOICE, face("b9"), true)).toBe("base")
    expect(handState(viewOf({ hand: "b9 b3", middle: "p8 p2", turn: "ben" }), NO_CHOICE, face("b9"))).toBe("base")
  })

  it("drops what was picked once the turn is gone or a card left the hand", () => {
    const view = viewOf({ hand: "b9 b3", middle: "p8 p2" })
    expect(validChoice(view, choose("b9"))).toEqual(choose("b9"))
    expect(validChoice(viewOf({ hand: "b9 b3", middle: "p8 p2", turn: "ben" }), choose("b9"))).toEqual(NO_CHOICE)
    expect(validChoice(viewOf({ hand: "b3", middle: "p8 p2" }), choose("b9"))).toEqual(NO_CHOICE)
  })
})

describe("pressing the middle", () => {
  it("leads the cards picked on a lead", () => {
    const view = viewOf({ hand: "r3 b4 g9" })
    expect(pressMiddle(stepOf(view, choose("g9")))).toEqual({ kind: "send", action: { type: "play", cards: ids("g9") } })
    expect(pressMiddle(stepOf(view, NO_CHOICE))).toBeNull()
  })

  it("plays on a set of several cards by pressing the card taken back, the rest discarded (p. 1)", () => {
    const view = viewOf({ hand: "b9 b3 r1", middle: "p8 p2" })
    const step = stepOf(view, choose("b9 b3"))
    expect(step).toMatchObject({ take: "choose" })
    expect(pressMiddle(step, face("p2"))).toEqual({ kind: "send", action: { type: "play", cards: ids("b9 b3"), pick: face("p2").id } })
    expect(pressMiddle(step)).toBeNull()
  })

  it("plays on a set of one card and takes it back without naming it, which the engine does", () => {
    const step = stepOf(viewOf({ hand: "b9 r1", middle: "p8" }), choose("b9"))
    expect(step).toMatchObject({ take: "one" })
    expect(pressMiddle(step)).toEqual({ kind: "send", action: { type: "play", cards: ids("b9") } })
  })

  it("takes nothing back when the play empties the hand, which ends it (p. 1)", () => {
    const step = stepOf(viewOf({ hand: "b9 b3", middle: "p8 p2" }), choose("b9 b3"))
    expect(step).toMatchObject({ take: "none", play: { empties: true } })
    expect(pressMiddle(step, face("p8"))).toEqual({ kind: "send", action: { type: "play", cards: ids("b9 b3") } })
  })
})

describe("what the ticker says", () => {
  it("tells the viewer what to do at each step, in the game's words, and nothing when only a button is left", () => {
    expect(promptOf(stepOf(viewOf({ hand: "r3 b4" }), NO_CHOICE), words)).toBe(words.pickLead)
    expect(promptOf(stepOf(viewOf({ hand: "r3 r4" }), NO_CHOICE), words)).toBe(words.pickLeadWhole)
    expect(promptOf(stepOf(viewOf({ hand: "r3 r4 r5" }), choose("r3 r4")), words)).toBe(words.leadWhole)
    expect(promptOf(stepOf(viewOf({ hand: "r3 b4" }), choose("r3")), words)).toBe(words.playLead)
    expect(promptOf(stepOf(viewOf({ hand: "b9 b3 r1", middle: "p8 p2" }), NO_CHOICE), words)).toBe(words.pickFollow)
    expect(promptOf(stepOf(viewOf({ hand: "b9 b3 r1", middle: "p8 p2" }), choose("b9")), words)).toBe(words.wrongCount)
    expect(promptOf(stepOf(viewOf({ hand: "b9 b3 r1", middle: "p8 p2" }), choose("b9 b3")), words)).toBe(words.takeChoose)
    expect(promptOf(stepOf(viewOf({ hand: "b9 r1", middle: "p8" }), choose("b9")), words)).toBe(words.takeOne)
    expect(promptOf(stepOf(viewOf({ hand: "b9 b3", middle: "p8 p2" }), choose("b9 b3")), words)).toBe(words.playLast)
    expect(promptOf(stepOf(viewOf({ hand: "r1 b2", middle: "p8" }), NO_CHOICE), words)).toBe(words.cannotPlay)
    expect(promptOf({ kind: "deal" }, words)).toBeNull()
    expect(promptOf({ kind: "none" }, words)).toBeNull()
  })

  it("says the too low of a set of one card that a pair could beat", () => {
    // on 8, the 5 alone is too low; with the other 5 it is 55
    const view = viewOf({ hand: "r5 b5", middle: "p8" })
    expect(promptOf(stepOf(view, choose("r5")), words)).toBe(words.tooLow)
  })

  it("names a card by its colour and its number, the colour being the name of its document", () => {
    expect(cardName(face("r7"), { ...words, cardName: "{color} {number}" }, { ...MISSING_CATALOG.colors, red: "Red" })).toBe("Red 7")
  })
})
