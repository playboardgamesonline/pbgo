import type { CharacterKey, Face, PlayerView, PublicPhase } from "@love-letter/engine"
import { describe, expect, it } from "vitest"
import { MISSING_CATALOG } from "../../lib/catalog"
import { type Choice, keepAction, lensIds, NO_CHOICE, playAction, pressable, pressCard, pickPlayer, pressDeck, pressGuess, pressMiddle, pressPlayer, promptOf, type Step, stepOf, validChoice } from "./turn"

const face = (id: number, type: CharacterKey): Face => ({ id, type })

/** A view of a table of `others` opponents as the viewer `ada` reads it, with what a test changes */
function viewOf({ hand, playable, phase, targets = ["ben", "cleo"] }: { hand: Face[]; playable?: number[]; phase?: PublicPhase; targets?: string[] }): PlayerView {
  return {
    options: {},
    me: { id: "ada", hand, playable: playable ?? hand.map((card) => card.id) },
    players: [],
    standings: [],
    deck: { size: 10 },
    aside: 1,
    faceUp: [],
    round: 1,
    target: 4,
    phase: phase ?? { kind: "turn", player: "ada", targets },
    results: null,
  }
}

const turn = (hand: Face[], extra: { playable?: number[]; targets?: string[] } = {}) => viewOf({ hand, ...extra })

/** What pressing a card holds, and sends: the choice it makes, or the action it sends */
const chosen = (press: ReturnType<typeof pressCard>) => (press?.kind === "choose" ? press.choice : undefined)
const sent = (press: ReturnType<typeof pressCard>) => (press?.kind === "send" ? press.action : undefined)

describe("what the board offers on the viewer's turn", () => {
  it("asks for a card first, and says when only the Countess can be played", () => {
    expect(stepOf(turn([face(1, "guard"), face(2, "priest")]), NO_CHOICE)).toEqual({ kind: "pick", forced: false, selected: null })
    expect(stepOf(turn([face(1, "countess"), face(2, "king")], { playable: [1] }), NO_CHOICE)).toEqual({ kind: "pick", forced: true, selected: null })
  })

  it("holds a card picked in the hand, raised, until the middle of the table is pressed", () => {
    const hand = [face(1, "priest"), face(2, "spy")]
    expect(stepOf(turn(hand), { card: 1 })).toEqual({ kind: "pick", forced: false, selected: hand[0] })
  })

  it("lights the players that can be picked for a Priest, a Baron or a King laid in the middle, never the viewer", () => {
    for (const type of ["priest", "baron", "king"] as const) {
      const hand = [face(1, type), face(2, "spy")]
      const laid = chosen(pressMiddle(turn(hand), stepOf(turn(hand), { card: 1 })))!
      expect(laid, type).toEqual({ card: 1, laid: true })
      expect(stepOf(turn(hand), laid), type).toEqual({ kind: "target", card: hand[0], targets: ["ben", "cleo"], self: false })
    }
  })

  it("lights the viewer as well for a Prince, who can pick any player, and only the viewer when the others are out or protected", () => {
    const hand = [face(1, "prince"), face(2, "spy")]
    expect(stepOf(turn(hand), { card: 1, laid: true })).toEqual({ kind: "target", card: hand[0], targets: ["ada", "ben", "cleo"], self: true })
    expect(stepOf(turn(hand, { targets: [] }), { card: 1, laid: true })).toEqual({ kind: "target", card: hand[0], targets: ["ada"], self: true })
  })

  it("asks a Guard's player on the table and the character it names in the row, the only player that can be picked chosen already", () => {
    const hand = [face(1, "guard"), face(2, "spy")]
    const laid: Choice = { card: 1, laid: true }
    expect(stepOf(turn(hand), laid)).toEqual({ kind: "name", card: hand[0], targets: ["ben", "cleo"], target: null })
    expect(stepOf(turn(hand, { targets: ["cleo"] }), laid)).toEqual({ kind: "name", card: hand[0], targets: ["cleo"], target: "cleo" })
    expect(stepOf(turn(hand), { ...laid, target: "ben" })).toEqual({ kind: "name", card: hand[0], targets: ["ben", "cleo"], target: "ben" })
  })

  it("forgets a Guard's player who can no longer be picked", () => {
    const hand = [face(1, "guard"), face(2, "spy")]
    expect(stepOf(turn(hand), { card: 1, laid: true, target: "dan" })).toMatchObject({ kind: "name", target: null })
  })

  it("never offers a card the Countess rule forbids, even when it is the one that was picked", () => {
    const hand = [face(1, "countess"), face(2, "king")]
    const view = turn(hand, { playable: [1] })
    expect(stepOf(view, { card: 2 })).toEqual({ kind: "pick", forced: true, selected: null })
    expect(pressable(view, hand[0]!)).toBe(true)
    expect(pressable(view, hand[1]!)).toBe(false)
    expect(pressCard(view, NO_CHOICE, hand[1]!)).toBeNull()
  })

  it("offers nothing to a spectator, to another player's turn, or to the viewer once the game is over", () => {
    const hand = [face(1, "guard"), face(2, "spy")]
    expect(stepOf({ ...turn(hand), me: null }, NO_CHOICE)).toEqual({ kind: "none" })
    expect(stepOf(viewOf({ hand, phase: { kind: "turn", player: "ben", targets: ["ada", "cleo"] } }), NO_CHOICE)).toEqual({ kind: "none" })
    expect(stepOf(viewOf({ hand, phase: { kind: "over" } }), NO_CHOICE)).toEqual({ kind: "none" })
    expect(pressable(viewOf({ hand, phase: { kind: "turn", player: "ben", targets: [] } }), hand[0]!)).toBe(false)
  })
})

describe("playing a card: a press on it in the hand, then on the middle of the table", () => {
  it("never plays a card by a press on it in the hand: the press picks it, whatever it does", () => {
    for (const type of ["spy", "handmaid", "countess", "princess", "chancellor", "guard", "priest", "baron", "king", "prince"] as const) {
      const hand = [face(1, type), face(2, "guard")]
      expect(chosen(pressCard(turn(hand), NO_CHOICE, hand[0]!)), type).toEqual({ card: 1 })
    }
  })

  it("plays a card that picks nobody when the middle is pressed", () => {
    for (const type of ["spy", "handmaid", "countess", "princess", "chancellor"] as const) {
      const hand = [face(1, type), face(2, "guard")]
      expect(sent(pressMiddle(turn(hand), stepOf(turn(hand), { card: 1 }))), type).toEqual({ type: "play", card: 1 })
    }
  })

  it("plays at the middle a card that picks another player when nobody can be picked: it has no effect and no player may be named", () => {
    for (const type of ["guard", "priest", "baron", "king"] as const) {
      const hand = [face(1, type), face(2, "spy")]
      const view = turn(hand, { targets: [] })
      expect(sent(pressMiddle(view, stepOf(view, { card: 1 }))), type).toEqual({ type: "play", card: 1 })
    }
  })

  it("does nothing at the middle while no card is picked", () => {
    const hand = [face(1, "spy"), face(2, "guard")]
    expect(pressMiddle(turn(hand), stepOf(turn(hand), NO_CHOICE))).toBeNull()
  })

  it("lays at the middle a card that picks a player until that player is chosen, and a Prince's own player is always there to be pressed", () => {
    for (const type of ["guard", "priest", "baron", "king", "prince"] as const) {
      const hand = [face(1, type), face(2, "spy")]
      expect(chosen(pressMiddle(turn(hand), stepOf(turn(hand), { card: 1 }))), type).toEqual({ card: 1, laid: true })
    }
    const prince = [face(1, "prince"), face(2, "spy")]
    const alone = turn(prince, { targets: [] })
    expect(chosen(pressMiddle(alone, stepOf(alone, { card: 1 })))).toEqual({ card: 1, laid: true })
  })

  it("puts the card picked back when it is pressed again, picks another when another is pressed, and takes a card laid back to the hand", () => {
    const hand = [face(1, "guard"), face(2, "king")]
    expect(chosen(pressCard(turn(hand), { card: 1 }, hand[0]!))).toEqual(NO_CHOICE)
    expect(chosen(pressCard(turn(hand), { card: 1 }, hand[1]!))).toEqual({ card: 2 })
    expect(chosen(pressCard(turn(hand), { card: 1, laid: true }, hand[0]!))).toEqual(NO_CHOICE)
    expect(chosen(pressCard(turn(hand), { card: 1, laid: true, target: "ben" }, hand[1]!))).toEqual({ card: 2 })
  })

  it("plays the card laid on the player pressed on the table", () => {
    const priest = stepOf(turn([face(1, "priest"), face(2, "spy")]), { card: 1, laid: true }) as Extract<Step, { kind: "target" }>
    expect(pressPlayer(priest, "ben")).toEqual({ kind: "send", action: { type: "play", card: 1, target: "ben" } })
  })

  it("plays the Guard by a value of the row once its player is chosen, the player picked and put back by a press", () => {
    const view = turn([face(1, "guard"), face(2, "spy")])
    const at = (choice: Choice) => stepOf(view, { ...choice, laid: true }) as Extract<Step, { kind: "name" }>
    expect(pressGuess(at({ card: 1 }), "baron")).toBeNull()
    expect(pickPlayer(at({ card: 1 }), "ben")).toEqual({ kind: "choose", choice: { card: 1, laid: true, target: "ben" } })
    expect(pressGuess(at({ card: 1, target: "ben" }), "baron")).toEqual({ kind: "send", action: { type: "play", card: 1, target: "ben", guess: "baron" } })
    // the Guard cannot name a Guard
    expect(pressGuess(at({ card: 1, target: "ben" }), "guard")).toBeNull()
    // pressed again, the player is put back
    expect(pickPlayer(at({ card: 1, target: "ben" }), "ben")).toEqual({ kind: "choose", choice: { card: 1, laid: true, target: null } })
  })
})

describe("a Chancellor's keep: the cards that go back pressed in order, then the deck", () => {
  const hand = [face(1, "guard"), face(2, "chancellor"), face(3, "king")]
  const keep = viewOf({ hand, phase: { kind: "keep", player: "ada" } })

  it("asks for the cards that go back under the deck, and every card of the hand can be pressed", () => {
    expect(stepOf(keep, NO_CHOICE)).toEqual({ kind: "keep", bottom: [], need: 2 })
    for (const card of hand) expect(pressable(keep, card)).toBe(true)
  })

  it("adds each card pressed after the ones before it, and once they are all picked the deck puts them under it in that order, the viewer keeping the last card", () => {
    const first = chosen(pressCard(keep, NO_CHOICE, hand[2]!))!
    expect(first).toEqual({ card: null, bottom: [3] })
    expect(stepOf(keep, first)).toEqual({ kind: "keep", bottom: [hand[2]], need: 2 })
    expect(pressDeck(stepOf(keep, first))).toBeNull()
    const both = chosen(pressCard(keep, first, hand[0]!))!
    expect(both).toEqual({ card: null, bottom: [3, 1] })
    const step = stepOf(keep, both)
    expect(step).toEqual({ kind: "order", kept: hand[1], bottom: [hand[2], hand[0]] })
    expect(sent(pressDeck(step))).toEqual({ type: "keep", card: 2, bottom: [3, 1] })
  })

  it("takes a card back out when it is pressed again, and a card pressed once both are picked takes the place of the last", () => {
    expect(chosen(pressCard(keep, { card: null, bottom: [3, 1] }, hand[2]!))).toEqual({ card: null, bottom: [1] })
    expect(chosen(pressCard(keep, { card: null, bottom: [3, 1] }, hand[1]!))).toEqual({ card: null, bottom: [3, 2] })
  })

  it("needs one card for a hand of two", () => {
    const two = viewOf({ hand: [face(1, "guard"), face(2, "chancellor")], phase: { kind: "keep", player: "ada" } })
    const picked = chosen(pressCard(two, NO_CHOICE, two.me!.hand[0]!))!
    expect(sent(pressDeck(stepOf(two, picked)))).toEqual({ type: "keep", card: 2, bottom: [1] })
    expect(keepAction(two.me!.hand[1]!, [two.me!.hand[0]!])).toEqual({ type: "keep", card: 2, bottom: [1] })
  })

  it("is not offered to the other players", () => {
    expect(stepOf(viewOf({ hand, phase: { kind: "keep", player: "ben" } }), NO_CHOICE)).toEqual({ kind: "none" })
    expect(pressCard(viewOf({ hand, phase: { kind: "keep", player: "ben" } }), NO_CHOICE, hand[0]!)).toBeNull()
  })
})

describe("dealing the next round", () => {
  it("offers the Deal button to the player who takes the first turn, and nothing to the others", () => {
    const between = (next: string): PublicPhase => ({ kind: "between", next, winners: ["ben"], spy: null, revealed: true, clock: false })
    expect(stepOf(viewOf({ hand: [], phase: between("ada") }), NO_CHOICE)).toEqual({ kind: "deal" })
    expect(stepOf(viewOf({ hand: [], phase: between("ben") }), NO_CHOICE)).toEqual({ kind: "none" })
  })
})

describe("what was picked", () => {
  it("ends when it no longer fits the view: the card left the hand, the turn passed or the rule forbids the card", () => {
    const hand = [face(1, "guard"), face(2, "spy")]
    const picked: Choice = { card: 1 }
    expect(validChoice(turn(hand), picked)).toBe(picked)
    expect(validChoice(turn([face(5, "king"), face(2, "spy")]), picked)).toEqual(NO_CHOICE)
    expect(validChoice(viewOf({ hand, phase: { kind: "turn", player: "ben", targets: ["ada"] } }), picked)).toEqual(NO_CHOICE)
    expect(validChoice(turn(hand, { targets: ["cleo"] }), picked)).toBe(picked)
    expect(validChoice(turn(hand, { playable: [2] }), picked)).toEqual(NO_CHOICE)
    expect(validChoice(turn(hand, { targets: [] }), picked)).toBe(picked)
    expect(validChoice({ ...turn(hand), me: null }, picked)).toEqual(NO_CHOICE)
    expect(validChoice(turn(hand), NO_CHOICE)).toBe(NO_CHOICE)
  })

  it("takes a card laid that picks nobody now back to the hand, still picked", () => {
    const hand = [face(1, "guard"), face(2, "spy")]
    const laid: Choice = { card: 1, laid: true }
    expect(validChoice(turn(hand), laid)).toBe(laid)
    expect(validChoice(turn(hand, { targets: [] }), laid)).toEqual({ card: 1 })
  })

  it("holds the cards that go back after a Chancellor while the keep goes on, and ends with it", () => {
    const hand = [face(1, "guard"), face(2, "chancellor"), face(3, "king")]
    const picked: Choice = { card: null, bottom: [3] }
    expect(validChoice(viewOf({ hand, phase: { kind: "keep", player: "ada" } }), picked)).toBe(picked)
    expect(validChoice(viewOf({ hand: [face(1, "guard")], phase: { kind: "keep", player: "ada" } }), picked)).toEqual(NO_CHOICE)
    expect(validChoice(viewOf({ hand, phase: { kind: "turn", player: "ada", targets: [] } }), picked)).toEqual(NO_CHOICE)
  })
})

describe("what is sent", () => {
  it("names the card, and the player and the character only when it has them", () => {
    expect(playAction(face(4, "handmaid"))).toEqual({ type: "play", card: 4 })
    expect(playAction(face(4, "priest"), "ben")).toEqual({ type: "play", card: 4, target: "ben" })
    expect(playAction(face(4, "guard"), "ben", "baron")).toEqual({ type: "play", card: 4, target: "ben", guess: "baron" })
  })
})

describe("what the ticker is told to say", () => {
  const words = Object.fromEntries(Object.keys(MISSING_CATALOG.words).map((key) => [key, `<${key}>`])) as typeof MISSING_CATALOG.words

  it("names what to do for each step, in the game's words, and nothing for the steps that need none", () => {
    expect(promptOf({ kind: "pick", forced: false, selected: null }, words)).toBe("<pickCard>")
    expect(promptOf({ kind: "pick", forced: true, selected: null }, words)).toBe("<mustPlayCountess>")
    expect(promptOf({ kind: "pick", forced: true, selected: face(1, "countess") }, words)).toBe("<pickCard>")
    expect(promptOf({ kind: "target", card: face(1, "priest"), targets: ["ben"], self: false }, words)).toBe("<chooseOther>")
    expect(promptOf({ kind: "target", card: face(1, "prince"), targets: ["ada", "ben"], self: true }, words)).toBe("<chooseAny>")
    expect(promptOf({ kind: "name", card: face(1, "guard"), targets: ["ben", "cleo"], target: null }, words)).toBe("<chooseOther>")
    expect(promptOf({ kind: "name", card: face(1, "guard"), targets: ["ben"], target: "ben" }, words)).toBe("<nameCharacter>")
    expect(promptOf({ kind: "keep", bottom: [], need: 2 }, words)).toBe("<keepOne>")
    expect(promptOf({ kind: "order", kept: face(2, "chancellor"), bottom: [face(1, "guard"), face(3, "king")] }, words)).toBe("<putBack>")
    // the Deal button says what it does by its label
    expect(promptOf({ kind: "deal" }, words)).toBeNull()
    expect(promptOf({ kind: "none" }, words)).toBeNull()
  })
})

describe("the cards the lens may hold", () => {
  it("are the faces on the table: the hand, the play areas, the hands laid down and the cards set aside, with the two faces of a reveal when they are there", () => {
    const view = { ...viewOf({ hand: [face(1, "guard"), face(2, "spy")] }), faceUp: [face(7, "priest")], players: [{ id: "ben", cards: 1, hand: [face(8, "king")], area: [face(9, "baron")], out: false, shielded: false, tokens: 0 }] }
    expect([...lensIds(view, false)].sort()).toEqual([1, 2, 7, 8, 9])
    expect([...lensIds(view, true)].filter((id) => id < 0)).toEqual([-100, -101])
  })
})
