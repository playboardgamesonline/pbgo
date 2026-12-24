import type { OptionValues } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { BONUS_TILES, type BonusTile } from "./catalogue"
import { GAME } from "./game"
import { results } from "./results"
import type { State } from "./types"
import {
  ALL_EXPANSIONS,
  cardIn,
  clueStep,
  discardNames,
  deckNames,
  giveClue,
  handOf,
  heightsOf,
  kinds,
  layout,
  names,
  newState,
  playCard,
  playStep,
  problems,
  refusal,
  seedOf,
  viewOf,
} from "./test-utils"

const AVALANCHE = { "hanabi-avalanche-of-colors": true }
const BLACK = { "hanabi-black-powder": true }
const FLAMBOYANTS = { "hanabi-5-flamboyants": true }

/** A table of 5 Flamboyants whose next bonus tile is `tile`. */
function withTile(state: State, tile: BonusTile): State {
  const index = BONUS_TILES.indexOf(tile)
  return { ...state, tiles: [index, ...BONUS_TILES.map((_, i) => i).filter((i) => i !== index)], spentTiles: [], bonus: null }
}

describe("the box with the expansions (Grands Feux, pp. 9–11)", () => {
  it("adds the 10 multicolor cards, the 10 black ones, or both, to the draw pile", () => {
    const count = (options: OptionValues) => {
      const s = newState(2, seedOf(1), options)
      return s.deck.length + s.hands.flat().length
    }
    expect(count({})).toBe(50)
    expect(count(AVALANCHE)).toBe(60)
    expect(count(BLACK)).toBe(60)
    expect(count(ALL_EXPANSIONS)).toBe(70)
  })

  it("deals the base game as before: the same seed with no expansion deals the same cards", () => {
    const before = newState(3, seedOf(2))
    const flags = newState(3, seedOf(2), { "hanabi-avalanche-of-colors": false, "hanabi-black-powder": false, "hanabi-5-flamboyants": false })
    expect(flags.deck).toEqual(before.deck)
    expect(flags.ids).toEqual(before.ids)
    expect(before.tiles).toBeUndefined()
  })

  it("shuffles the six bonus tiles face down at a table of 5 Flamboyants", () => {
    const s = newState(4, seedOf(3), FLAMBOYANTS)
    expect([...s.tiles!].sort()).toEqual([0, 1, 2, 3, 4, 5])
    expect(viewOf(s, "ana").tiles).toEqual({ left: 6, spent: [] })
    expect(viewOf(newState(4, seedOf(3)), "ana").tiles).toBeNull()
  })

  it("shows the fireworks of the table in the order of the colours, and names only the five colours of the base game", () => {
    const view = viewOf(newState(3, seedOf(4), ALL_EXPANSIONS), null)
    expect(view.fireworks.map((firework) => firework.color)).toEqual(["white", "red", "blue", "yellow", "green", "multi", "black"])
    expect(view.colors).toEqual(["white", "red", "blue", "yellow", "green", "multi", "black"])
    expect(view.clueColors).toEqual(["white", "red", "blue", "yellow", "green"])
    expect(view.topScore).toBe(30)
    expect(viewOf(newState(3, seedOf(4), BLACK), null).topScore).toBe(25)
  })

  it("reads a game stored before the expansions, with five fireworks", () => {
    const s = layout({ players: 2, turn: "ana", hands: { ana: ["red-1"] } })
    const old = { ...s, fireworks: s.fireworks.slice(0, 5) }
    const after = playCard(old, "ana", "red-1")
    expect(heightsOf(after)).toEqual({ white: 0, red: 1, blue: 0, yellow: 0, green: 0 })
  })
})

describe("Avalanche of Colors (Grands Feux, p. 9)", () => {
  it("points out the multicolor cards with every colour named, and notes a card pointed out for two colours as multicolor", () => {
    const s = layout({ players: 2, turn: "ana", options: AVALANCHE, hands: { bob: ["multi-1", "red-2", "blue-3", "white-4", "green-1"] } })
    const red = clueStep(s, "ana", "bob", { color: "red" })
    expect(red.events[0]!.event).toMatchObject({ kind: "clue", color: "red", cards: [cardIn(s, "bob", "multi-1"), cardIn(s, "bob", "red-2")] })
    const row = handOf(red.state, "bob")
    expect(row.map((card) => card.color)).toEqual(["red", "red", null, null, null])
    // not pointed out for red: neither red nor multicolor
    expect(row[2]!.notColors).toEqual(["red", "multi"])
    const blue = giveClue({ ...red.state, turn: 0 }, "ana", "bob", { color: "blue" })
    expect(handOf(blue, "bob").map((card) => card.color)).toEqual(["multi", "red", "blue", null, null])
    expect(problems(blue)).toEqual([])
  })

  it("refuses to name the multicolor colour", () => {
    const s = layout({ players: 2, turn: "ana", options: AVALANCHE })
    expect(refusal(() => giveClue(s, "ana", "bob", { color: "multi" }))).toBe("INVALID_CHOICE")
  })

  it("builds a sixth firework from 1 to 5: the best score is 30, Divine", () => {
    const s = layout({ players: 2, turn: "ana", options: AVALANCHE, fireworks: { white: 5, red: 5, blue: 5, yellow: 5, green: 5, multi: 4 }, hands: { ana: ["multi-5"] } })
    const won = playCard(s, "ana", "multi-5")
    expect(results(won)).toMatchObject({ coop: "won", ending: "fireworks", score: 30, rating: "divine" })
    expect(results(won)!.players[0]!.detail.map((line) => line.key)).toEqual(["white", "red", "blue", "yellow", "green", "multi"])
  })

  it("rates 25 to 29 Legendary", () => {
    const s = layout({ players: 2, turn: "ana", options: AVALANCHE, rest: "away", turnsLeft: 1, fireworks: { white: 5, red: 5, blue: 5, yellow: 5, green: 5, multi: 2 }, clues: 4 })
    const over = GAME.apply(s, { type: "discard", playerId: "ana", card: s.hands[0]![0]!.id })
    expect(results(over)).toMatchObject({ score: 27, rating: "legendary" })
  })
})

describe("Black Powder (Grands Feux, p. 10)", () => {
  it("builds the black firework from 5 down to 1, and a black card that does not continue it is a mistake", () => {
    const s = layout({ players: 2, turn: "ana", options: BLACK, hands: { ana: ["black-1", "black-5", "black-4"], bob: ["black-5"] } })
    expect(kinds(playStep(s, "ana", "black-1"))).toContain("mistake")
    const five = playCard(s, "ana", "black-5")
    expect(heightsOf(five).black).toBe(1)
    const four = playCard({ ...five, turn: 0 }, "ana", "black-4")
    expect(names(four, four.fireworks[6]!)).toEqual(["black-5", "black-4"])
  })

  it("completes it with the 1, which brings a blue token back as the other colours do", () => {
    const s = layout({ players: 2, turn: "ana", options: BLACK, fireworks: { black: 4 }, clues: 5, hands: { ana: ["black-1"] } })
    const step = playStep(s, "ana", "black-1")
    expect(step.events.map(({ event }) => event)).toContainEqual({ kind: "complete", color: "black", bonus: true })
    expect(step.state.clues).toBe(6)
  })

  it("answers no colour: a black card is never pointed out for a colour, and black cannot be named", () => {
    const s = layout({ players: 2, turn: "ana", options: BLACK, hands: { bob: ["black-2", "red-2", "blue-3", "white-4", "green-1"] } })
    const red = giveClue(s, "ana", "bob", { color: "red" })
    expect(handOf(red, "bob").map((card) => card.color)).toEqual([null, "red", null, null, null])
    expect(refusal(() => giveClue(s, "ana", "bob", { color: "black" }))).toBe("INVALID_CHOICE")
    const twos = giveClue(s, "ana", "bob", { value: 2 })
    expect(handOf(twos, "bob").map((card) => card.value)).toEqual([2, 2, null, null, null])
  })

  it("takes a point off the score for each card the black firework lacks: the booklet's 5, 4 and 3 cost 2 points", () => {
    const s = layout({ players: 2, turn: "ana", options: BLACK, rest: "away", turnsLeft: 1, clues: 4, fireworks: { white: 4, red: 3, blue: 2, yellow: 5, green: 4, black: 3 } })
    const over = GAME.apply(s, { type: "discard", playerId: "ana", card: s.hands[0]![0]!.id })
    expect(results(over)).toMatchObject({ score: 16, rating: "excellent" })
    expect(results(over)!.players[0]!.detail.find((line) => line.key === "black")).toEqual({ key: "black", points: -2 })
  })

  it("never scores under 0", () => {
    const s = layout({ players: 2, turn: "ana", options: BLACK, rest: "away", turnsLeft: 1, clues: 4, fireworks: { white: 1 } })
    const over = GAME.apply(s, { type: "discard", playerId: "ana", card: s.hands[0]![0]!.id })
    expect(results(over)).toMatchObject({ coop: "won", score: 0, rating: "risible" })
  })
})

describe("5 Flamboyants (Grands Feux, p. 11)", () => {
  const complete = (tile: BonusTile, extra: Parameters<typeof layout>[0] = {}) =>
    withTile(layout({ players: 3, turn: "ana", options: FLAMBOYANTS, fireworks: { red: 4 }, hands: { ana: ["red-5", "white-1", "white-1", "blue-1", "blue-2"] }, clues: 5, ...extra }), tile)

  it("turns a bonus tile in place of the blue token of a complete firework", () => {
    const step = playStep(complete("extraClue"), "ana", "red-5")
    expect(step.events.map(({ event }) => event)).toContainEqual({ kind: "complete", color: "red", bonus: false })
    expect(step.events.map(({ event }) => event)).toContainEqual({ kind: "tile", by: "ana", tile: "extraClue", clue: true, repaired: false, lost: false })
    expect(step.state.clues).toBe(6)
    expect(step.state.spentTiles).toEqual([0])
    expect(viewOf(step.state, null).tiles).toEqual({ left: 5, spent: ["extraClue"] })
    // the turn goes on as after any play: a card drawn, the next player
    expect(kinds(step)).toEqual(["play", "complete", "tile", "draw"])
    expect(step.state.turn).toBe(1)
  })

  it("`repair`: a red token leaves the lid and a blue token comes back; with no red token, the blue token all the same", () => {
    const repaired = playCard(complete("repair", { mistakes: 2 }), "ana", "red-5")
    expect([repaired.mistakes, repaired.clues]).toEqual([1, 6])
    const none = playCard(complete("repair"), "ana", "red-5")
    expect([none.mistakes, none.clues]).toEqual([0, 6])
  })

  it("`colorClue`: the player gives information about a colour, for free, to the player of their choice, and only then draws", () => {
    const s = complete("colorClue", { hands: { ana: ["red-5", "white-1", "white-1", "blue-1", "blue-2"], cleo: ["green-1", "green-2", "white-3", "red-1", "red-2"] } })
    const turned = playStep(s, "ana", "red-5")
    expect(kinds(turned)).toEqual(["play", "complete", "tile"])
    expect(GAME.waitingFor!(turned.state)).toEqual(["ana"])
    expect(viewOf(turned.state, "bob").bonus).toEqual({ player: "ana", tile: "colorClue", cards: [] })
    expect(viewOf(turned.state, "bob").can).toEqual({ clue: false, discard: false })
    // nothing else until the tile is applied
    expect(refusal(() => GAME.apply(turned.state, { type: "clue", playerId: "ana", target: "bob", value: 1 }))).toBe("INVALID_ACTION")
    expect(refusal(() => GAME.apply(turned.state, { type: "bonus", playerId: "ana", target: "bob", value: 1 }))).toBe("INVALID_CHOICE")
    expect(refusal(() => GAME.apply(turned.state, { type: "bonus", playerId: "ana", target: "ana", color: "red" }))).toBe("INVALID_TARGET")
    expect(refusal(() => GAME.apply(turned.state, { type: "bonus", playerId: "bob", target: "cleo", color: "red" }))).toBe("NOT_YOUR_TURN")
    const told = GAME.step!(turned.state, { type: "bonus", playerId: "ana", target: "cleo", color: "green" })
    expect(told.events[0]!.event).toMatchObject({ kind: "clue", by: "ana", to: "cleo", color: "green", free: true })
    expect(told.state.clues).toBe(5)
    expect(handOf(told.state, "cleo").map((card) => card.color)).toEqual(["green", "green", null, null, null])
    expect(kinds(told)).toEqual(["clue", "draw"])
    expect(told.state.turn).toBe(1)
    expect(problems(told.state)).toEqual([])
  })

  it("`numberClue`: information about a value, for free", () => {
    const turned = playCard(complete("numberClue"), "ana", "red-5")
    const told = GAME.apply(turned, { type: "bonus", playerId: "ana", target: "bob", value: 3 })
    expect(told.clues).toBe(5)
    expect(told.turn).toBe(1)
  })

  it("`recycle`: a card of the discard pile chosen and shuffled back into the draw pile", () => {
    const s = complete("recycle", { discard: ["green-5", "blue-4"] })
    const turned = playCard(s, "ana", "red-5")
    const cards = viewOf(turned, "ana").bonus!.cards
    expect(names(turned, cards)).toEqual(["green-5", "blue-4"])
    const back = GAME.apply(turned, { type: "bonus", playerId: "ana", card: cards[0]! })
    expect(discardNames(back)).toEqual(["blue-4"])
    expect(deckNames(back).concat(handOf(back, "ana").map((card) => names(back, [card.id])[0]!))).toContain("green-5")
    // It goes back into hiding under an id nobody has seen
    expect(back.ids).not.toContain(cards[0])
    expect(problems(back)).toEqual([])
  })

  it("`recycle` with the draw pile empty is `secondChance`; with the discard pile empty it is lost", () => {
    const empty = playStep(complete("recycle"), "ana", "red-5")
    expect(empty.events.map(({ event }) => event)).toContainEqual({ kind: "tile", by: "ana", tile: "recycle", clue: false, repaired: false, lost: true })
    expect(empty.state.turn).toBe(1)
    const noDeck = complete("recycle", { discard: ["white-1", "blue-3"], rest: "away", deck: [] })
    const turned = playCard({ ...noDeck, turnsLeft: 3 }, "ana", "red-5")
    expect(viewOf(turned, "ana").bonus).toMatchObject({ tile: "secondChance", cards: [cardOf(turned, "white-1")] })
  })

  it("`secondChance`: a card of the discard pile that fits is laid on its firework; one that does not fit is refused, and none that fits loses the tile", () => {
    const s = complete("secondChance", { discard: ["white-2", "blue-1", "white-1"] })
    const turned = playCard(s, "ana", "red-5")
    expect(names(turned, viewOf(turned, "ana").bonus!.cards)).toEqual(["blue-1", "white-1"])
    expect(refusal(() => GAME.apply(turned, { type: "bonus", playerId: "ana", card: cardOf(turned, "white-2") }))).toBe("INVALID_CHOICE")
    const laid = GAME.step!(turned, { type: "bonus", playerId: "ana", card: cardOf(turned, "blue-1") })
    expect(kinds(laid)).toEqual(["replay", "draw"])
    expect(heightsOf(laid.state).blue).toBe(1)
    const lost = playStep(complete("secondChance", { discard: ["white-3"] }), "ana", "red-5")
    expect(lost.events.map(({ event }) => event)).toContainEqual({ kind: "tile", by: "ana", tile: "secondChance", clue: false, repaired: false, lost: true })
  })

  it("`secondChance` that completes a firework turns a new tile at once", () => {
    const s = complete("secondChance", { fireworks: { red: 4, blue: 4 }, discard: ["blue-5"] })
    const turned = playCard(s, "ana", "red-5")
    const chained = GAME.step!(turned, { type: "bonus", playerId: "ana", card: cardOf(turned, "blue-5") })
    expect(kinds(chained).slice(0, 3)).toEqual(["replay", "complete", "tile"])
    expect(chained.state.spentTiles).toHaveLength(2)
  })

  it("gives the blue token of the base game once the six tiles are turned", () => {
    const s = { ...complete("extraClue"), tiles: [], spentTiles: [0, 1, 2, 3, 4, 5] }
    const step = playStep(s, "ana", "red-5")
    expect(step.events.map(({ event }) => event)).toContainEqual({ kind: "complete", color: "red", bonus: true })
  })

  it("plays a waiting tile for a player who is away", () => {
    for (const tile of BONUS_TILES) {
      const turned = playCard(complete(tile, { discard: ["white-1"] }), "ana", "red-5")
      if (GAME.waitingFor!(turned).includes("ana") && turned.turn === 0) {
        const played = GAME.autoPlayFor!(turned, "ana")
        expect(played.turn, tile).toBe(1)
        expect(problems(played), tile).toEqual([])
      }
    }
  })
})

/** The id of the first card of `face` in the discard pile. */
function cardOf(state: State, face: string): number {
  const id = state.discard.find((each) => names(state, [each])[0] === face)
  if (id === undefined) throw new Error(`No ${face} in the discard pile`)
  return id
}
