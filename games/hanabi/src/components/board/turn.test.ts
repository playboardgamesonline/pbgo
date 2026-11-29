import { GAME, partsOf, type PlayerView, setupGame, type State } from "@hanabi/engine"
import { describe, expect, it } from "vitest"
import { MISSING_CATALOG } from "../../lib/catalog"
import { chooseTold, clueAction, handOfViewer, moveAction, NO_PICK, offerOf, pointedBy, pressOwnCard, pressTeammate, promptOf, validPick } from "./turn"

const PLAYERS = ["ana", "ben", "cy"].map((id) => ({ id, nickname: id.toUpperCase() }))
const fresh = (): State => setupGame({ players: PLAYERS, seed: 5 })
const turnOf = (state: State) => state.seats[state.turn]!
const otherThan = (state: State, id: string) => state.seats.find((seat) => seat !== id)!
const viewOf = (state: State, id: string | null): PlayerView => GAME.view(state, id ?? "stranger")
const words = MISSING_CATALOG.words
const nickname = (id: string) => id.toUpperCase()

describe("what the board offers the viewer", () => {
  it("on their turn: their cards to pick, and every other player to give information to while a blue token is in the lid", () => {
    const state = fresh()
    const me = turnOf(state)
    const offer = offerOf(viewOf(state, me), NO_PICK)
    expect(offer).toMatchObject({ myTurn: true, hand: true, play: false, discard: false, move: null, clue: null })
    expect(offer.teammates.sort()).toEqual(state.seats.filter((id) => id !== me).sort())
    expect(promptOf(viewOf(state, me), offer, words, nickname)).toBe(words.yourMove)
  })

  it("with no blue token in the lid: no teammate to tell anything, the cards still to pick, and a prompt that says so", () => {
    const state = { ...fresh(), clues: 0 }
    const me = turnOf(state)
    const offer = offerOf(viewOf(state, me), NO_PICK)
    expect(offer.teammates).toEqual([])
    expect(offer.hand).toBe(true)
    expect(promptOf(viewOf(state, me), offer, words, nickname)).toBe(words.noClueToken)
  })

  it("a card picked on their turn: the fireworks take it, the discard pile too while the lid has room, and the buttons that move it", () => {
    const state = { ...fresh(), clues: 5 }
    const me = turnOf(state)
    const view = viewOf(state, me)
    const card = handOfViewer(view)[1]!.id
    const offer = offerOf(view, pressOwnCard(NO_PICK, card))
    expect(offer).toMatchObject({ play: true, discard: true, move: { card, left: true, right: true, shifted: false } })
    expect(promptOf(view, offer, words, nickname)).toBe(words.playOrDiscard)
    // the 8 tokens in the lid: no discard
    const full = offerOf(viewOf(fresh(), me), { kind: "card", card })
    expect(full).toMatchObject({ play: true, discard: false })
    expect(promptOf(viewOf(fresh(), me), full, words, nickname)).toBe(words.playOnly)
  })

  it("out of turn: their cards to pick, to move or shift them, and nothing else", () => {
    const state = fresh()
    const me = otherThan(state, turnOf(state))
    const view = viewOf(state, me)
    const first = handOfViewer(view)[0]!.id
    const offer = offerOf(view, { kind: "card", card: first })
    expect(offer).toMatchObject({ myTurn: false, hand: true, teammates: [], play: false, discard: false, move: { card: first, left: false, right: true } })
    expect(promptOf(view, offer, words, nickname)).toBe(words.moveOwnCard)
    expect(promptOf(view, offerOf(view, NO_PICK), words, nickname)).toBeNull()
  })

  it("a teammate picked on the viewer's turn: what they can be told, and what is told so far", () => {
    const state = fresh()
    const me = turnOf(state)
    const target = otherThan(state, me)
    const picked = pressTeammate(NO_PICK, target)
    const view = viewOf(state, me)
    expect(offerOf(view, picked).clue).toEqual({ player: target, told: null })
    expect(promptOf(view, offerOf(view, picked), words, nickname)).toBe(words.tellTeammate)
    const told = chooseTold(picked, { color: "red" })
    expect(offerOf(view, told).clue).toEqual({ player: target, told: { color: "red" } })
    // chosen again, it is put back
    expect(chooseTold(told, { color: "red" })).toEqual(picked)
    expect(clueAction(target, { value: 3 })).toEqual({ type: "clue", target, value: 3 })
  })

  it("offers nothing to a spectator, while a move is on its way, or once the game is over", () => {
    const state = fresh()
    expect(offerOf(viewOf(state, null), NO_PICK)).toMatchObject({ hand: false, teammates: [] })
    expect(offerOf(viewOf(state, turnOf(state)), NO_PICK, true)).toMatchObject({ hand: false, teammates: [] })
    const over = GAME.debug!.over!(state)
    expect(offerOf(viewOf(over, turnOf(state)), NO_PICK)).toMatchObject({ hand: false, teammates: [] })
  })
})

describe("a pick", () => {
  it("is dropped when it no longer fits the view: a card that left the hand, a teammate once the turn passed or the lid is empty", () => {
    const state = fresh()
    const me = turnOf(state)
    const target = otherThan(state, me)
    expect(validPick(viewOf(state, me), { kind: "card", card: 9999 })).toEqual(NO_PICK)
    expect(validPick(viewOf({ ...state, clues: 0 }, me), { kind: "teammate", player: target, told: null })).toEqual(NO_PICK)
    expect(validPick(viewOf(state, target), { kind: "teammate", player: me, told: null })).toEqual(NO_PICK)
    const kept = { kind: "teammate" as const, player: target, told: null }
    expect(validPick(viewOf(state, me), kept)).toBe(kept)
  })

  it("of a card already picked lets it go, and so does a teammate pressed again", () => {
    expect(pressOwnCard({ kind: "card", card: 4 }, 4)).toEqual(NO_PICK)
    expect(pressOwnCard({ kind: "card", card: 4 }, 5)).toEqual({ kind: "card", card: 5 })
    expect(pressTeammate({ kind: "teammate", player: "ben", told: null }, "ben")).toEqual(NO_PICK)
  })
})

describe("the cards a piece of information points at", () => {
  it("are every card of that colour, or of that value, of the hand as the viewer sees it", () => {
    const state = fresh()
    const me = turnOf(state)
    const target = otherThan(state, me)
    const hand = viewOf(state, me).hands.find((h) => h.playerId === target)!.cards
    const { color, value } = partsOf(hand[0]!.face!)
    expect(pointedBy(hand, { color })).toEqual(hand.filter((card) => partsOf(card.face!).color === color).map((card) => card.id))
    expect(pointedBy(hand, { value })).toEqual(hand.filter((card) => partsOf(card.face!).value === value).map((card) => card.id))
  })
})

describe("a move of a card of the hand", () => {
  it("goes one place to the left or to the right, never past an end", () => {
    const state = fresh()
    const me = turnOf(state)
    const view = viewOf(state, me)
    const hand = handOfViewer(view)
    expect(moveAction(view, hand[1]!.id, -1)).toEqual({ type: "move", card: hand[1]!.id, position: 0 })
    expect(moveAction(view, hand[1]!.id, 1)).toEqual({ type: "move", card: hand[1]!.id, position: 2 })
    expect(moveAction(view, hand[0]!.id, -1)).toBeNull()
    expect(moveAction(view, hand.at(-1)!.id, 1)).toBeNull()
  })
})
