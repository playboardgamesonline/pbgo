import { createRng, EngineError, nextRound, stepOf, waitingPlayers } from "./test-utils"
import { describe, expect, it } from "vitest"
import { type CardId, cardOf, deckFor } from "./catalogue"
import { GAME } from "./game"
import { totalsOf } from "./machine"
import { playable, ledOf } from "./trick"
import { SCHADENFREUDE_ERROR_CODES, type State } from "./types"

const T0 = 1_700_000_000_000
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` }))

/** A whole game of random legal moves, the points counted again beside the engine from the events alone */
function game(n: number, seed: number) {
  const rng = createRng(seed)
  let s: State = GAME.setup({ players: players(n), options: {}, seed })
  let piles: Map<number, CardId>[] = s.seats.map(() => new Map())
  const totals = s.seats.map(() => 0)
  let rounds = 0
  for (let moves = 0; !GAME.isOver(s); moves++) {
    expect(moves).toBeLessThan(5000)
    const [who] = waitingPlayers(GAME, s)
    if (who === undefined) {
      s = nextRound(s)
      continue
    }
    const seat = s.seats.indexOf(who)
    const hand = s.hands[seat]!
    const legal = playable(hand, ledOf(s.trick.map((play) => play.card)))
    const illegal = hand.find((card) => !legal.includes(card))
    if (illegal) expect(() => GAME.apply(s, { type: "play", playerId: who, card: illegal })).toThrow(expect.objectContaining({ code: "MUST_FOLLOW" }))
    const card = legal[Math.floor(rng() * legal.length)]!
    const done = stepOf(GAME, s, { type: "play", playerId: who, card, at: T0 + moves })
    s = done.state
    for (const { event } of done.events) {
      if (event.type === "trick") {
        const pile = piles[s.seats.indexOf(event.playerId)]!
        for (const id of event.kept) {
          const { value } = cardOf(id)
          if (!pile.delete(value)) pile.set(value, id)
        }
        expect(event.kept.length + event.discarded.length).toBe(n)
        expect(event.kept).not.toContain("jester:10")
        expect([...s.piles[s.seats.indexOf(event.playerId)]!].sort()).toEqual([...pile.values()].sort())
      }
      if (event.type === "scored") {
        rounds++
        piles.forEach((pile, i) => (totals[i] = Math.max(0, totals[i]! + [...pile.keys()].reduce((a, b) => a + b, 0))))
        expect(event.totals).toEqual(totals)
        piles = s.seats.map(() => new Map())
      }
    }
    // Every card is in one place at the most, and is one of the table's
    const seen = [...s.hands.flat(), ...s.piles.flat(), ...s.trick.map((play) => play.card)]
    expect(new Set(seen).size).toBe(seen.length)
    expect(seen.every((id) => deckFor(n).includes(id))).toBe(true)
  }
  return { s, rounds }
}

describe("whole games of random legal moves", () => {
  it.each([3, 4, 5])("hold at %i players", (n) => {
    for (let seed = 1; seed <= 60; seed++) {
      const { s, rounds } = game(n, seed)
      const totals = totalsOf(s)
      expect(rounds).toBe(s.scores.length)
      expect(Math.max(...totals)).toBeGreaterThan(40)
      const results = GAME.view(s, "p0").results!
      const inside = totals.filter((total) => total <= 40)
      const counted = inside.length === 0 ? totals : inside
      const alone = counted.filter((total) => counted.filter((other) => other === total).length === 1)
      if (alone.length === 0) expect(results.winners).toEqual(s.seats)
      else expect(results.winners).toEqual([s.seats[totals.indexOf(Math.max(...alone))]])
    }
    // 180 whole games, the rules checked after every move: half a second alone, but more than the 5 s of a test on a runner busy with other packages
  }, 60_000)
})

describe("the break and the leader", () => {
  it("waits for nobody between two rounds, then the lowest score that nobody shares leads", () => {
    for (let seed = 1; seed < 30; seed++) {
      let s = GAME.setup({ players: players(4), options: {}, seed })
      while (s.scores.length === 0) s = GAME.autoPlayFor!(s, waitingPlayers(GAME, s)[0]!, T0)
      if (GAME.isOver(s)) continue
      expect(waitingPlayers(GAME, s)).toEqual([])
      const totals = totalsOf(s)
      const next = nextRound(s)
      expect(next.round).toBe(2)
      const alone = totals.filter((total) => totals.filter((other) => other === total).length === 1)
      if (alone.length > 0) expect(totals[next.leader]).toBe(Math.min(...alone))
      expect(next.piles.flat()).toEqual([])
    }
  })
})

describe("refusals", () => {
  const s = GAME.setup({ players: players(3), options: {}, seed: 9 })
  const active = s.seats[s.leader]!
  const code = (action: unknown) => {
    try {
      GAME.apply(s, action as never)
    } catch (error) {
      return (error as EngineError).code
    }
  }
  it("are the game's codes", () => {
    const other = (s.leader + 1) % 3
    expect(code({ type: "play", playerId: s.seats[other], card: s.hands[other]![0] })).toBe("NOT_YOUR_TURN")
    expect(code({ type: "play", playerId: active, card: s.hands[other]![0] })).toBe("UNKNOWN_CARD")
    expect(code({ type: "play", playerId: active })).toBe("UNKNOWN_CARD")
    expect(code({ type: "nextRound", playerId: active })).toBe("INVALID_ACTION")
    expect(new Set(SCHADENFREUDE_ERROR_CODES).size).toBe(SCHADENFREUDE_ERROR_CODES.length)
  })
})

describe("the debug commands", () => {
  it.each(Object.keys(GAME.debug!))("%s gives a table that plays on to its end", (name) => {
    for (const n of [3, 4, 5]) {
      let s = GAME.debug![name]!(GAME.setup({ players: players(n), options: {}, seed: 5 }))
      while (!GAME.isOver(s)) s = GAME.autoPlayFor!(s, waitingPlayers(GAME, s)[0]!)
      expect(GAME.view(s, "p0").results).not.toBeNull()
    }
  })
})
