import { describe, expect, it } from "vitest"
import { GOAT, THOR } from "./catalogue"
import { GAME } from "./game"
import { isSet, legalPlays, playRefusal, setValue } from "./sets"
import { setupGame } from "./setup"
import { cards, handOf, kinds, layout, playCards, playRandomly, playStep, players, problems, refusal, seedOf, shorts } from "./test-utils"

// The two expansions of Odin, each one card shuffled into the deck and its own rules sheet: Thor's Hammer (`odin-thors-hammer`) and the Grumpy Goat
// (`odin-grumpy-goat`). The rules sheets are cited as "Thor's sheet" and "the Goat's sheet".

const BOTH = { "odin-thors-hammer": true, "odin-grumpy-goat": true }

describe("setting up with the expansions", () => {
  it("leaves the cards of the expansions out of a table that chose none", () => {
    const state = setupGame({ players: players(6), seed: seedOf(1) })
    expect([...state.hands.flat(), ...state.aside]).toHaveLength(54)
    expect(problems(state)).toEqual([])
  })

  it("shuffles the card of each expansion chosen into the deck: one or two cards set aside at six players", () => {
    for (const [options, aside] of [[{ "odin-thors-hammer": true }, 1], [{ "odin-grumpy-goat": true }, 1], [BOTH, 2]] as const) {
      const state = setupGame({ players: players(6), options, seed: seedOf(2) })
      expect(state.aside, JSON.stringify(options)).toHaveLength(aside)
      expect(problems(state)).toEqual([])
    }
  })

  it("keeps both cards in play at two players, where two colours are out: they have no colour", () => {
    const state = setupGame({ players: players(2), options: BOTH, seed: seedOf(3) })
    expect([...state.hands.flat(), ...state.aside]).toHaveLength(38)
    expect(problems(state)).toEqual([])
  })
})

describe("Thor's Hammer (Thor's sheet)", () => {
  const thor = { extensions: ["odin-thors-hammer"] as const }

  it("beats any set, whatever its count and its value, and is played alone", () => {
    expect(playRefusal(cards("thor r1"), cards("thor"), cards("k9 b9 g9"))).toBeNull()
    expect(playRefusal(cards("thor r1"), cards("thor"), cards("r9"))).toBeNull()
    expect(isSet(cards("thor r1"))).toBe(false)
    expect(playRefusal(cards("thor r1 r2"), cards("thor r1"), cards("b3"))).toBe("NOT_A_SET")
  })

  it("takes back a card of the set it beat, the rest discarded, and stays in the middle as a 10", () => {
    const state = layout({ ...thor, hands: { ana: "r1", bob: "thor b2", cleo: "g1" }, middle: "k9 r9 b9", turn: "bob" })
    const played = playStep(state, "bob", "thor", "r9")
    expect(kinds(played)).toEqual(["play"])
    expect(played.events[0]!.event).toMatchObject({ kind: "play", value: 10, over: 999, picked: "card-red-9" })
    expect(shorts(played.state, played.state.middle)).toBe("thor")
    expect(handOf(played.state, "bob")).toBe("b2 r9")
    expect(shorts(played.state, played.state.discard)).toBe("k9 b9")
    expect(problems(played.state, { rigged: true })).toEqual([])
  })

  it("wins the hand at once when it is the player's last card: nothing is taken back", () => {
    const state = layout({ ...thor, hands: { ana: "r1", bob: "thor", cleo: "g1 g2" }, middle: "k9", turn: "bob" })
    expect(refusal(() => playCards(state, "bob", "thor", "k9"))).toBe("INVALID_CHOICE")
    const played = playStep(state, "bob", "thor")
    expect(kinds(played)).toEqual(["play", "end", "deal"])
    expect(played.state.scores).toEqual([[1, 0, 2]])
  })

  it("may start a round, like any card: it is then the 10 in the middle", () => {
    const state = layout({ ...thor, hands: { ana: "thor r1 r2" } })
    const led = playStep(state, "ana", "thor")
    expect(led.events[0]!.event).toMatchObject({ kind: "lead", value: 10 })
  })

  it("in the middle, is beaten only by a set of exactly two cards worth more than 10, and goes to that player's hand", () => {
    expect(playRefusal(cards("r9 b1"), cards("r9"), cards("thor"))).toBe("WRONG_COUNT")
    expect(playRefusal(cards("r9 r8 r7 b1"), cards("r9 r8 r7"), cards("thor"))).toBe("WRONG_COUNT")
    expect(playRefusal(cards("r1 b1 g2"), cards("r1 b1"), cards("thor"))).toBeNull()
    expect(setValue(cards("r1 b1"))).toBe(11)
    const state = layout({ ...thor, hands: { ana: "r1 b1 g5", bob: "k2" }, middle: "thor", turn: "ana", players: 2, out: ["orange", "pink"] })
    const played = playStep(state, "ana", "r1 b1")
    expect(played.events[0]!.event).toMatchObject({ kind: "play", value: 11, over: 10, picked: "card-thor" })
    expect(handOf(played.state, "ana")).toBe("g5 thor")
  })

  it("scores 5 points when it is still in a hand at the end of a hand", () => {
    const state = layout({ ...thor, hands: { ana: "g4", bob: "thor b2", cleo: "k1" } })
    expect(playCards(state, "ana", "g4").scores).toEqual([[0, 6, 1]])
  })
})

describe("the Grumpy Goat (the Goat's sheet)", () => {
  const goat = { extensions: ["odin-grumpy-goat"] as const }

  it("is a 0 of any colour: alone it is worth 0, and in a set of one colour it is the last digit", () => {
    expect(setValue(cards("goat"))).toBe(0)
    expect(setValue(cards("r2 goat r7"))).toBe(720)
    expect(isSet(cards("r2 r7 goat"))).toBe(true)
    expect(isSet(cards("b5 goat"))).toBe(true)
  })

  it("never joins a set of one number, the others being no 0", () => {
    expect(isSet(cards("r7 b7 goat"))).toBe(false)
    expect(playRefusal(cards("r7 b7 goat"), cards("r7 b7 goat"), cards("k1 g1"))).toBe("NOT_A_SET")
  })

  it("may start a round alone, worth 0, which any card beats", () => {
    const state = layout({ ...goat, hands: { ana: "goat r1 r2", bob: "b1 b2" } })
    const led = playStep(state, "ana", "goat")
    expect(led.events[0]!.event).toMatchObject({ kind: "lead", value: 0 })
    expect(playStep(led.state, "bob", "b1", "goat").events[0]!.event).toMatchObject({ kind: "play", value: 1, over: 0, picked: "card-goat" })
  })

  it("lets a set of one colour gain a card: a 7 and the Goat (70) beat two 6s (66)", () => {
    expect(playRefusal(cards("r7 goat b1"), cards("r7 goat"), cards("k6 g6"))).toBeNull()
    expect(playRefusal(cards("r1 goat b1"), cards("r1 goat"), cards("k6 g6"))).toBe("TOO_LOW")
  })

  it("counts in a whole hand of one colour, which may be led at once", () => {
    const state = layout({ ...goat, hands: { ana: "r2 goat r9", bob: "b1", cleo: "g1" } })
    expect(kinds(playStep(state, "ana", "r2 goat r9"))).toEqual(["lead", "end", "deal"])
  })

  it("scores 5 points when it is still in a hand at the end of a hand", () => {
    const state = layout({ ...goat, hands: { ana: "g4", bob: "goat b2", cleo: "k1" } })
    expect(playCards(state, "ana", "g4").scores).toEqual([[0, 6, 1]])
  })
})

describe("both expansions together", () => {
  it("a set with the Goat beats Thor when it is worth more than 10, and not the 1 and the Goat, worth 10", () => {
    expect(playRefusal(cards("r2 goat"), cards("r2 goat"), cards("thor"))).toBeNull()
    expect(playRefusal(cards("r1 goat"), cards("r1 goat"), cards("thor"))).toBe("TOO_LOW")
  })

  it("lists every play a hand holding both cards may make on the set in the middle", () => {
    const hand = cards("thor goat r5 r6")
    const plays = legalPlays(hand, cards("k3 b3")).map((indexes) => indexes.map((i) => hand[i]!).join(" "))
    expect(plays).toContain(THOR)
    expect(plays).toContain(`${GOAT} card-red-5`)
    expect(plays).toContain(`${GOAT} card-red-5 card-red-6`)
    expect(plays).not.toContain(`${THOR} ${GOAT}`)
  })

  it("play to the end at every table size, with random moves and absent players, and break no rule", () => {
    for (let n = 2; n <= 6; n++) {
      for (let i = 0; i < 4; i++) {
        const start = setupGame({ players: players(n), options: BOTH, seed: seedOf(40 + 10 * n + i) })
        const states = playRandomly(start, seedOf(i))
        const last = states.at(-1)!
        expect(GAME.isOver(last), `${n} players, game ${i}`).toBe(true)
        for (const state of states) expect(problems(state), `${n} players, game ${i}`).toEqual([])
      }
    }
  }, 60_000)
})
