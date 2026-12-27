import { describe, expect, it } from "vitest"
import { beginOf, deadlineOf, playFor, playOn, ROUND_BREAK_SECONDS, waitingPlayers } from "@pbgo/engine-kit"
import { hearts } from "./game"
import { deckFor, MOON_POINTS, QUEEN_OF_SPADES, TWO_OF_CLUBS } from "./machine"
import { legalCards } from "./rules"
import { type Action, type Card, COUNT_SECONDS, type State } from "./types"

const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` }))
const card = (id: string): Card => {
  const [suit, rank] = id.split("-")
  return { id, suit: suit as Card["suit"], rank: Number(rank) }
}

/** Everybody gives their first three cards */
function passAll(state: State): State {
  let s = state
  for (const player of state.players) s = hearts.apply(s, { type: "passCards", playerId: player.id, cardIds: player.hand.slice(0, 3).map((c) => c.id) })
  return s
}

/** A table in the middle of a round, built by hand */
function table(hands: string[][], patch: Partial<State> = {}): State {
  const base = hearts.setup({ players: players(hands.length), options: {}, seed: 1 })
  return {
    ...base,
    phase: "playing",
    passes: {},
    players: base.players.map((p, i) => ({ ...p, hand: hands[i]!.map(card), taken: [] })),
    activePlayer: 0,
    trick: [],
    tricksPlayed: 1,
    heartsBroken: false,
    ...patch,
  }
}

describe("Hearts", () => {
  it("shares the whole deck out evenly at 3 to 6 players, the two of clubs always in", () => {
    for (const n of [3, 4, 5, 6]) {
      const s = hearts.setup({ players: players(n), options: {}, seed: n })
      const sizes = s.players.map((p) => p.hand.length)
      expect(new Set(sizes).size).toBe(1)
      expect(sizes[0]! * n).toBe(deckFor(n).length)
      expect(s.players.some((p) => p.hand.some((c) => c.id === TWO_OF_CLUBS))).toBe(true)
    }
  })

  it("passes three cards to the left, then right, across and holds at four", () => {
    let s = hearts.setup({ players: players(4), options: {}, seed: 7 })
    expect(s.phase).toBe("passing")
    const given = s.players[0]!.hand.slice(0, 3).map((c) => c.id)
    s = passAll(s)
    expect(s.phase).toBe("playing")
    expect(given.every((id) => s.players[1]!.hand.some((c) => c.id === id))).toBe(true)
    const directions = [1, 2, 3, 4, 5].map((round) => hearts.view({ ...s, round }, "p0").direction)
    expect(directions).toEqual(["left", "right", "across", "hold", "left"])
  })

  it("refuses a wrong pass and keeps the passes secret", () => {
    const s = hearts.setup({ players: players(4), options: {}, seed: 8 })
    const p0 = s.players[0]!
    expect(() => hearts.apply(s, { type: "passCards", playerId: "p0", cardIds: [p0.hand[0]!.id] })).toThrow(expect.objectContaining({ code: "INVALID_PASS" }))
    const after = hearts.apply(s, { type: "passCards", playerId: "p0", cardIds: p0.hand.slice(0, 3).map((c) => c.id) })
    expect(hearts.view(after, "p1").me?.passed).toBeNull()
    expect(hearts.view(after, "p1").players[0]!.hasPassed).toBe(true)
    expect(JSON.stringify(hearts.view(after, "p1"))).not.toContain(p0.hand[0]!.id + '"')
  })

  it("has the holder of the two of clubs lead it", () => {
    const s = passAll(hearts.setup({ players: players(4), options: {}, seed: 9 }))
    const leader = s.players[s.activePlayer]!
    expect(leader.hand.some((c) => c.id === TWO_OF_CLUBS)).toBe(true)
    const other = leader.hand.find((c) => c.id !== TWO_OF_CLUBS)!
    expect(() => hearts.apply(s, { type: "playCard", playerId: leader.id, cardId: other.id })).toThrow(expect.objectContaining({ code: "MUST_LEAD_TWO_OF_CLUBS" }))
  })

  it("makes players follow suit, keeps points off the first trick and hearts unled until broken", () => {
    const first = table([["clubs-2", "hearts-5"], ["clubs-9", "hearts-9"], ["spades-12", "diamonds-4"], ["hearts-2", "hearts-3"]], { tricksPlayed: 0 })
    let s = hearts.apply(first, { type: "playCard", playerId: "p0", cardId: "clubs-2" })
    expect(() => hearts.apply(s, { type: "playCard", playerId: "p1", cardId: "hearts-9" })).toThrow(expect.objectContaining({ code: "MUST_FOLLOW_SUIT" }))
    s = hearts.apply(s, { type: "playCard", playerId: "p1", cardId: "clubs-9" })
    expect(() => hearts.apply(s, { type: "playCard", playerId: "p2", cardId: QUEEN_OF_SPADES })).toThrow(expect.objectContaining({ code: "NO_POINTS_FIRST_TRICK" }))
    s = hearts.apply(s, { type: "playCard", playerId: "p2", cardId: "diamonds-4" })
    // nothing but hearts: one may be played on the first trick
    s = hearts.apply(s, { type: "playCard", playerId: "p3", cardId: "hearts-2" })
    expect(s.heartsBroken).toBe(true)
    expect(s.lastTrick?.winnerId).toBe("p1")

    const lead = table([["hearts-4", "clubs-3"], ["clubs-5"], ["clubs-6"]])
    expect(() => hearts.apply(lead, { type: "playCard", playerId: "p0", cardId: "hearts-4" })).toThrow(expect.objectContaining({ code: "HEARTS_NOT_BROKEN" }))
    expect(legalCards(lead, lead.players[0]!.hand).map((c) => c.id)).toEqual(["clubs-3"])
    const onlyHearts = table([["hearts-4"], ["clubs-5"], ["clubs-6"]])
    expect(() => hearts.apply(onlyHearts, { type: "playCard", playerId: "p0", cardId: "hearts-4" })).not.toThrow()
  })

  it("gives the trick to the highest card of the led suit and its points to the winner", () => {
    const s0 = table([["diamonds-10", "clubs-3"], ["diamonds-14", "clubs-4"], ["hearts-13", "clubs-5"]], { heartsBroken: true })
    let s = hearts.apply(s0, { type: "playCard", playerId: "p0", cardId: "diamonds-10" })
    s = hearts.apply(s, { type: "playCard", playerId: "p1", cardId: "diamonds-14" })
    s = hearts.apply(s, { type: "playCard", playerId: "p2", cardId: "hearts-13" })
    expect(s.lastTrick?.winnerId).toBe("p1")
    expect(s.players[s.activePlayer]!.id).toBe("p1")
    expect(hearts.view(s, "p0").players[1]!.roundPoints).toBe(1)
  })

  it("scores the moon: 26 to every other player, none to the shooter", () => {
    const hearts13 = Array.from({ length: 13 }, (_, i) => `hearts-${i + 2}`)
    const s0 = table([["spades-14"], ["spades-2"], ["spades-3"]])
    const ready: State = { ...s0, players: s0.players.map((p, i) => ({ ...p, taken: i === 0 ? [...hearts13, QUEEN_OF_SPADES].map(card) : [] })) }
    let s = hearts.apply(ready, { type: "playCard", playerId: "p0", cardId: "spades-14" })
    s = hearts.apply(s, { type: "playCard", playerId: "p1", cardId: "spades-2" })
    s = hearts.apply(s, { type: "playCard", playerId: "p2", cardId: "spades-3" })
    expect(s.players.map((p) => p.pointsPerRound.at(-1))).toEqual([0, MOON_POINTS, MOON_POINTS])
    const plain = hearts.apply(hearts.apply(hearts.apply({ ...ready, options: { ...ready.options, moon: false } }, { type: "playCard", playerId: "p0", cardId: "spades-14" }), { type: "playCard", playerId: "p1", cardId: "spades-2" }), { type: "playCard", playerId: "p2", cardId: "spades-3" })
    expect(plain.players.map((p) => p.pointsPerRound.at(-1))).toEqual([MOON_POINTS, 0, 0])
  })

  it("plays whole games to the target at every table size, 26 points dealt each round, the fewest winning", () => {
    for (let seed = 0; seed < 24; seed++) {
      const n = 3 + (seed % 4)
      const target = seed % 2 === 0 ? 50 : 100
      const ended = playOn(hearts, hearts.setup({ players: players(n), options: { target }, seed }), 20000)
      expect(ended.phase).toBe("over")
      const view = hearts.view(ended, "p0")
      const totals = view.players.map((p) => p.points)
      expect(Math.max(...totals)).toBeGreaterThanOrEqual(target)
      for (let r = 0; r < ended.players[0]!.pointsPerRound.length; r++) {
        const round = ended.players.map((p) => p.pointsPerRound[r]!)
        expect([MOON_POINTS, MOON_POINTS * (n - 1)]).toContain(round.reduce((a, b) => a + b, 0))
      }
      const best = Math.min(...totals)
      expect(view.results!.winners.sort()).toEqual(view.players.filter((p) => p.points === best).map((p) => p.id).sort())
    }
  })

  it("carries no text in its options or score lines", () => {
    for (const [key, def] of Object.entries(hearts.options)) {
      expect(def, key).not.toHaveProperty("label")
      expect(def, key).not.toHaveProperty("help")
    }
    const ended = playOn(hearts, hearts.setup({ players: players(4), options: { target: 50 }, seed: 3 }), 20000)
    for (const line of hearts.view(ended, "p0").results!.players.flatMap((p) => p.detail)) expect(hearts.scoreLines).toContain(line.key)
  })

  it("shows only the player's own hand", () => {
    const s = passAll(hearts.setup({ players: players(4), options: {}, seed: 4 }))
    const view = hearts.view(s, "p1")
    expect(view.me?.hand).toEqual(s.players[1]!.hand)
    for (const c of s.players[0]!.hand) expect(JSON.stringify(view)).not.toContain(`"${c.id}"`)
    expect(hearts.view(s, null).me).toBeNull()
  })

  it("debug commands", () => {
    const s = hearts.setup({ players: players(4), options: {}, seed: 5 })
    expect(hearts.debug!.passed!(s).phase).toBe("playing")
    expect(hearts.debug!.turn!(s).lastTrick).not.toBeNull()
    expect(hearts.debug!.round!(s).round).toBe(2)
    expect(hearts.debug!.over!(s).phase).toBe("over")
  })
})

describe("the break between two rounds", () => {
  const T0 = 1_700_000_000_000

  it("waits for nobody, then its clock deals the next round", () => {
    let s = beginOf(hearts, hearts.setup({ players: players(4), options: {}, seed: 3 }), T0)
    while (s.phase !== "between") s = playFor(hearts, s, waitingPlayers(hearts, s)[0]!, T0)
    expect(waitingPlayers(hearts, s)).toEqual([])
    const due = deadlineOf(hearts, s)!
    expect(due.at).toBe(T0 + (COUNT_SECONDS + ROUND_BREAK_SECONDS) * 1000)
    const next = hearts.apply(s, due.action as Action)
    expect(next.round).toBe(2)
    expect(next.phase).toBe("passing")
    expect(next.break).toBeUndefined()
  })

  it("is not a player's to end", () => {
    let s = beginOf(hearts, hearts.setup({ players: players(4), options: {}, seed: 3 }), T0)
    while (s.phase !== "between") s = playFor(hearts, s, waitingPlayers(hearts, s)[0]!, T0)
    expect(() => hearts.apply(s, { type: "nextRound", playerId: "p0", at: T0 } as unknown as Action)).toThrow(expect.objectContaining({ code: "INVALID_ACTION" }))
  })
})
