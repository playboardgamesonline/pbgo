import { createSaveableRng, issueIds, shuffle, sideSeed } from "@pbgo/engine-kit"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CATALOGUE, COLORS } from "./catalogue"
import { MAX_PLAYERS, MIN_PLAYERS, setupGame, setupStep } from "./setup"
import { names, newState, players, problems, refusal, seedOf } from "./test-utils"

afterEach(() => vi.restoreAllMocks())

describe("setting a game up (2019 rulebook, p. 2)", () => {
  it("seats 2 to 5 players (p. 1)", () => {
    expect([MIN_PLAYERS, MAX_PLAYERS]).toEqual([2, 5])
  })

  it("puts the 8 blue tokens in the lid and no red one, with no firework and an empty discard pile", () => {
    for (let n = 2; n <= 5; n++) {
      const s = newState(n)
      expect(s.clues).toBe(8)
      expect(s.mistakes).toBe(0)
      expect(s.fireworks).toEqual(COLORS.map(() => []))
      expect(s.discard).toEqual([])
      expect(s.turnsLeft).toBeNull()
      expect(problems(s)).toEqual([])
    }
  })

  it("deals 5 cards to each player at 2 or 3 players and 4 at 4 or 5, which leaves 40, 35, 34 or 30 cards in the draw pile", () => {
    const sizes = [2, 3, 4, 5].map((n) => {
      const s = newState(n)
      return { hands: s.hands.map((hand) => hand.length), deck: s.deck.length }
    })
    expect(sizes).toEqual([
      { hands: [5, 5], deck: 40 },
      { hands: [5, 5, 5], deck: 35 },
      { hands: [4, 4, 4, 4], deck: 34 },
      { hands: [4, 4, 4, 4, 4], deck: 30 },
    ])
  })

  it("deals cards nothing is known of, none shifted", () => {
    for (const card of newState(4).hands.flat()) expect(card).toEqual({ id: card.id, color: null, value: null, notColors: [], notValues: [], shifted: false })
  })

  it("shuffles the 50 cards: each id once, the box whole", () => {
    const s = newState(3)
    const placed = [...s.deck, ...s.hands.flat().map((card) => card.id)]
    expect(new Set(placed).size).toBe(50)
    expect(names(s, placed).sort()).toEqual([...CATALOGUE].sort())
  })

  it("fills a hand as a draw does, each card dealt at the left end, so the first card dealt ends at the right (the reading validated for p. 4)", () => {
    // the shuffle of the same seed, written again with the kit: the deal takes the top of the pile, a block of cards seat after seat
    const seed = seedOf(3)
    const pile = shuffle(issueIds(CATALOGUE.length, createSaveableRng(sideSeed(seed, 1))), createSaveableRng(seed))
    const s = newState(2, seed)
    expect(s.hands[0]!.map((card) => card.id)).toEqual(pile.slice(0, 5).reverse())
    expect(s.hands[1]!.map((card) => card.id)).toEqual(pile.slice(5, 10).reverse())
    expect(s.deck).toEqual(pile.slice(10))
  })

  it("draws the first player from the seed (the reading validated for p. 2): every seat starts some games, and the log opens with it", () => {
    const firsts = new Set<number>()
    for (let i = 0; i < 40; i++) firsts.add(newState(4, seedOf(i)).turn)
    expect([...firsts].sort()).toEqual([0, 1, 2, 3])
    const opened = setupStep({ players: players(3), seed: seedOf(5) })
    expect(opened.events).toEqual([{ event: { kind: "start", first: opened.state.seats[opened.state.turn] } }])
  })

  it("gives the same game for the same seed, and another deal for another one", () => {
    expect(newState(3, seedOf(1))).toEqual(newState(3, seedOf(1)))
    expect(newState(3, seedOf(1)).deck).not.toEqual(newState(3, seedOf(2)).deck)
    expect(setupStep({ players: players(3), seed: seedOf(1) }).state).toEqual(setupGame({ players: players(3), seed: seedOf(1) }))
  })

  it("draws nothing from Math.random once a seed is given", () => {
    const random = vi.spyOn(Math, "random")
    newState(5, seedOf(7))
    expect(random).not.toHaveBeenCalled()
  })

  it("keeps the ids of the players only, never their nicknames", () => {
    expect(JSON.stringify(newState(3))).not.toMatch(/ANA|BOB|CLEO/)
  })

  it("refuses a table it cannot play with INVALID_PLAYERS: nobody, one player, six, the same id twice, an empty id", () => {
    expect(refusal(() => setupGame({ players: [] }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: players(1) }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [...players(5), { id: "fay", nickname: "FAY" }] }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [players(2)[0]!, { id: "ana", nickname: "Twin" }] }))).toBe("INVALID_PLAYERS")
    expect(refusal(() => setupGame({ players: [{ id: "", nickname: "Nobody" }, ...players(2)] }))).toBe("INVALID_PLAYERS")
  })
})
