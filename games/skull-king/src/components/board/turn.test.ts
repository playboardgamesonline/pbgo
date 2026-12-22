import { GAME, type PlayerView, type State, waitingPlayers } from "@skull-king/engine"
import { describe, expect, it } from "vitest"
import { type Vocabulary, WORD_FIELDS } from "../../lib/words"
import { bandOfBid, bidCardsOf, handState, NO_CHOICE, pressBid, pressDeclaration, pressHand, promptOf, stepOf, validChoice } from "./turn"

// What the viewer does with the mouse, read from views of real tables: the engine's own setup and debug commands bring a table to each situation.

const PLAYERS = ["alice", "bob", "carol", "dan"].map((id) => ({ id, nickname: id }))
const open = (seed = 5, players = PLAYERS): State => GAME.setup({ players, options: {}, seed })
const run = (state: State, command: string) => GAME.debug![command]!(state)
/** The view of the player the game waits for alone, or of `who` */
const viewOf = (state: State, who?: string): PlayerView => GAME.view(state, who ?? waitingPlayers(GAME, state)[0]!)
/** Words that say their own name, so a test reads which was chosen */
const WORDS = Object.fromEntries(WORD_FIELDS.map((field) => [field, `${field}:{count}{suit}`])) as Vocabulary
const SUITS = { parrot: { name: "Parrot" }, map: { name: "Pirate Map" }, chest: { name: "Treasure Chest" }, "jolly-roger": { name: "Jolly Roger" } }

describe("the bids", () => {
  it("are offered to every seated player at once, from 0 to the cards dealt, and the bid made is the viewer's own (reading 3, reading 9)", () => {
    const state = open()
    const view = GAME.view(state, "carol")
    expect(stepOf(view)).toEqual({ kind: "bid", max: 1, bid: null })
    const bid = GAME.apply(state, { type: "bid", playerId: "carol", amount: 1 })
    expect(stepOf(GAME.view(bid, "carol"))).toEqual({ kind: "bid", max: 1, bid: 1 })
    expect(stepOf(GAME.view(state, null))).toEqual({ kind: "none" })
  })

  it("send a bid in range, a new number to bid again, and nothing for the number already bid or one past the cards dealt", () => {
    const step = { kind: "bid" as const, max: 3, bid: 1 }
    expect(pressBid(step, 2)).toEqual({ kind: "send", action: { type: "bid", amount: 2 } })
    expect(pressBid(step, 0)).toEqual({ kind: "send", action: { type: "bid", amount: 0 } })
    expect(pressBid(step, 1)).toBeNull()
    expect(pressBid(step, 4)).toBeNull()
    expect(pressBid({ kind: "none" }, 1)).toBeNull()
  })

  it("are made on the bid reminder cards: the 0–4 alone up to four cards dealt, the 5–9 beside it from five, and the two face down of ten from ten (p. 6)", () => {
    expect(bidCardsOf(1).map((card) => card.kind)).toEqual(["low"])
    expect(bidCardsOf(4).map((card) => card.kind)).toEqual(["low"])
    expect(bidCardsOf(5).map((card) => card.kind)).toEqual(["low", "high"])
    expect(bidCardsOf(9).map((card) => card.kind)).toEqual(["low", "high"])
    expect(bidCardsOf(10).map((card) => card.kind)).toEqual(["low", "high", "ten"])
    expect([0, 4, 5, 9, 10].map(bandOfBid)).toEqual([
      { kind: "low", band: 0 },
      { kind: "low", band: 4 },
      { kind: "high", band: 0 },
      { kind: "high", band: 4 },
      { kind: "ten", band: 0 },
    ])
  })

  it("are told by the ticker: the range before a bid, the bid made after", () => {
    expect(promptOf({ kind: "bid", max: 4, bid: null }, NO_CHOICE, WORDS, SUITS)).toBe("bidPick:4{suit}")
    expect(promptOf({ kind: "bid", max: 4, bid: 2 }, NO_CHOICE, WORDS, SUITS)).toBe("bidChange:2{suit}")
  })
})

describe("the cards of the hand", () => {
  const playing = () => run(open(), "bids")

  it("can be played by the player of the turn, the cards the lead suit forbids dark, and stand as they are off their turn", () => {
    const state = run(run(open(9), "lastRound"), "bids")
    const view = viewOf(state)
    const step = stepOf(view)
    expect(step.kind).toBe("play")
    for (const face of view.me!.hand) expect(handState(step, NO_CHOICE, face), face.type).toBe(view.me!.playable.includes(face.id) ? "interactive" : "disabled")
    const other = GAME.view(state, PLAYERS.map((player) => player.id).find((id) => id !== view.me!.id)!)
    for (const face of other.me!.hand) expect(handState(stepOf(other), NO_CHOICE, face)).toBe("base")
    expect(handState(step, NO_CHOICE, view.me!.hand[0]!, true)).toBe("base")
  })

  it("can be picked ahead by a player who has not played to the trick yet, but for the Tigress, who asks what she is played as", () => {
    const state = run(run(run(open(9), "lastRound"), "bids"), "tigressInHand")
    const leader = waitingPlayers(GAME, state)[0]!
    const others = PLAYERS.map((player) => player.id).filter((id) => id !== leader)
    for (const id of others) {
      const view = GAME.view(state, id)
      expect(stepOf(view)).toEqual({ kind: "ahead", cards: view.me!.hand.filter((face) => face.type !== "tigress").map((face) => face.id) })
    }
    const view = GAME.view(state, leader)
    const card = view.me!.hand.find((face) => view.me!.playable.includes(face.id) && face.type !== "tigress")!
    const after = GAME.apply(state, { type: "play", playerId: leader, card: card.id })
    expect(stepOf(GAME.view(after, leader))).toEqual({ kind: "none" })
  })

  it("play the card pressed, the lead suit named by the ticker when there is one (p. 7)", () => {
    const view = viewOf(playing())
    const step = stepOf(view)
    const card = view.me!.hand.find((face) => view.me!.playable.includes(face.id) && face.type !== "tigress")!
    expect(pressHand(step, NO_CHOICE, card)).toEqual({ kind: "send", action: { type: "play", card: card.id } })
    expect(promptOf({ kind: "play", playable: [card.id], led: null }, NO_CHOICE, WORDS, SUITS)).toBe("playCard:{count}{suit}")
    expect(promptOf({ kind: "play", playable: [card.id], led: "map" }, NO_CHOICE, WORDS, SUITS)).toBe("followSuit:{count}Pirate Map")
  })

  it("pick the Tigress, then play her as the button pressed says, a Pirate or an Escape (p. 10); she is put back by a second press or when the turn passes", () => {
    const state = run(playing(), "tigressInHand")
    const view = viewOf(state)
    const step = stepOf(view)
    const tigress = view.me!.hand.find((face) => face.type === "tigress")!
    const picked = pressHand(step, NO_CHOICE, tigress)
    expect(picked).toEqual({ kind: "choose", choice: { tigress: tigress.id } })
    const choice = picked!.kind === "choose" ? picked!.choice : NO_CHOICE
    expect(handState(step, choice, tigress)).toBe("selected")
    expect(promptOf(step, choice, WORDS, SUITS)).toBe("tigressHint:{count}{suit}")
    expect(pressDeclaration(step, choice, "pirate")).toEqual({ kind: "send", action: { type: "play", card: tigress.id, as: "pirate" } })
    expect(pressDeclaration(step, choice, "escape")).toEqual({ kind: "send", action: { type: "play", card: tigress.id, as: "escape" } })
    expect(pressDeclaration(step, NO_CHOICE, "pirate")).toBeNull()
    expect(pressHand(step, choice, tigress)).toEqual({ kind: "choose", choice: NO_CHOICE })
    expect(validChoice(view, choice)).toBe(choice)
    const after = GAME.apply(state, { type: "play", playerId: view.me!.id, card: tigress.id, as: "escape" })
    expect(validChoice(GAME.view(after, view.me!.id), choice)).toEqual(NO_CHOICE)
  })

  it("take no press on a card the viewer may not play", () => {
    const step = { kind: "play" as const, playable: [1, 2], led: "parrot" as const }
    expect(pressHand(step, NO_CHOICE, { id: 3, type: "map-4" })).toBeNull()
    expect(pressHand({ kind: "none" }, NO_CHOICE, { id: 1, type: "map-4" })).toBeNull()
  })
})

describe("between two rounds", () => {
  it("the next dealer deals, which the board does by itself, and nobody else has anything to do", () => {
    const state = run(open(3), "round")
    const view = GAME.view(state, null)
    expect(view.phase.kind).toBe("between")
    const dealer = view.phase.kind === "between" ? view.phase.dealer : ""
    expect(stepOf(GAME.view(state, dealer))).toEqual({ kind: "deal" })
    for (const { id } of PLAYERS.filter((player) => player.id !== dealer)) expect(stepOf(GAME.view(state, id))).toEqual({ kind: "none" })
    expect(promptOf({ kind: "deal" }, NO_CHOICE, WORDS, SUITS)).toBeNull()
  })

  it("and once the game is over nobody has anything to do", () => {
    const over = run(open(), "over")
    for (const { id } of PLAYERS) expect(stepOf(GAME.view(over, id))).toEqual({ kind: "none" })
  })
})
