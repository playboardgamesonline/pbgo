import { describe, expect, it } from "vitest"
import { beginOf, deadlineOf, playFor, playOn, ROUND_BREAK_SECONDS, waitingPlayers } from "@pbgo/engine-kit"
import { belote } from "./game"
import { CAPOT, FULL_DECK, ROUND_POINTS } from "./machine"
import { legalCards } from "./rules"
import { type Card, type State, type Action, COUNT_SECONDS } from "./types"

const players = (n = 4) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` }))
const card = (id: string): Card => {
  const [suit, rank] = id.split("-")
  return { id, suit: suit as Card["suit"], rank: Number(rank) }
}

/** A table in the middle of a round, built by hand: hearts are trump, p0 took */
function table(hands: string[][], patch: Partial<State> = {}): State {
  const base = belote.setup({ players: players(), options: {}, seed: 1 })
  return {
    ...base,
    phase: "playing",
    turned: null,
    stock: [],
    players: base.players.map((p, i) => ({ ...p, hand: hands[i]!.map(card) })),
    activePlayer: 0,
    trump: "hearts",
    taker: 0,
    trick: [],
    tricksPlayed: 0,
    belote: null,
    ...patch,
  }
}

const play = (s: State, playerId: string, cardId: string) => belote.apply(s, { type: "playCard", playerId, cardId })

describe("Belote", () => {
  it("is played by four with the 32-card deck: five cards each, one turned up, the rest in the stock", () => {
    expect(FULL_DECK).toHaveLength(32)
    expect(() => belote.setup({ players: players(3), options: {}, seed: 1 })).toThrow()
    const s = belote.setup({ players: players(), options: {}, seed: 2 })
    expect(s.players.map((p) => p.hand.length)).toEqual([5, 5, 5, 5])
    expect(s.turned).not.toBeNull()
    expect(s.stock).toHaveLength(11)
    expect(s.phase).toBe("bidding")
    expect(s.activePlayer).toBe(0)
  })

  it("gives the taker the turned card and two more, the others three, and leads from the player after the dealer", () => {
    const s0 = belote.setup({ players: players(), options: {}, seed: 3 })
    const turned = s0.turned!
    let s = belote.apply(s0, { type: "bid", playerId: "p0", take: false })
    s = belote.apply(s, { type: "bid", playerId: "p1", take: true })
    expect(s.phase).toBe("playing")
    expect(s.trump).toBe(turned.suit)
    expect(s.taker).toBe(1)
    expect(s.players.map((p) => p.hand.length)).toEqual([8, 8, 8, 8])
    expect(s.players[1]!.hand.some((c) => c.id === turned.id)).toBe(true)
    expect(s.activePlayer).toBe(0)
  })

  it("names another suit in the second turn, and deals again when all pass twice", () => {
    const s0 = belote.setup({ players: players(), options: {}, seed: 4 })
    const turned = s0.turned!
    let s = s0
    for (const id of ["p0", "p1", "p2", "p3"]) s = belote.apply(s, { type: "bid", playerId: id, take: false })
    expect(s.bidTurn).toBe(2)
    expect(() => belote.apply(s, { type: "bid", playerId: "p0", take: true, suit: turned.suit })).toThrow(expect.objectContaining({ code: "INVALID_BID" }))
    const other = (["clubs", "diamonds", "spades", "hearts"] as const).find((suit) => suit !== turned.suit)!
    const taken = belote.apply(s, { type: "bid", playerId: "p0", take: true, suit: other })
    expect(taken.trump).toBe(other)
    for (const id of ["p0", "p1", "p2", "p3"]) s = belote.apply(s, { type: "bid", playerId: id, take: false })
    expect(s.phase).toBe("bidding")
    expect(s.dealer).toBe(0)
    expect(s.round).toBe(1)
    expect(s.activePlayer).toBe(1)
  })

  it("makes players follow suit, trump and overtrump, unless their partner is winning", () => {
    // p0 leads spades; p1 has no spades: must trump
    const s0 = table([["spades-14"], ["hearts-7", "clubs-7"], ["spades-7"], ["hearts-11", "hearts-8"]])
    let s = play(s0, "p0", "spades-14")
    expect(() => play(s, "p1", "clubs-7")).toThrow(expect.objectContaining({ code: "MUST_TRUMP" }))
    s = play(s, "p1", "hearts-7")
    s = play(s, "p2", "spades-7")
    // p3 must go over the seven of trumps: the eight would not
    expect(legalCards(s, 3).map((c) => c.id)).toEqual(["hearts-11", "hearts-8"])
    // partner winning: free
    const free = play(table([["spades-14"], ["spades-7"], ["clubs-7", "hearts-9"], ["spades-8"]]), "p0", "spades-14")
    const after = play(free, "p1", "spades-7")
    expect(legalCards(after, 2).map((c) => c.id).sort()).toEqual(["clubs-7", "hearts-9"])
    // trump lead: a higher trump when one can
    const led = play(table([["hearts-9"], ["hearts-11", "hearts-7"], ["clubs-7"], ["clubs-8"]]), "p0", "hearts-9")
    expect(() => play(led, "p1", "hearts-7")).toThrow(expect.objectContaining({ code: "MUST_OVERTRUMP" }))
  })

  it("ranks the jack and the nine of trumps highest, and an ace over a ten in a plain suit", () => {
    let s = table([["hearts-14"], ["hearts-9"], ["hearts-11"], ["hearts-10"]])
    for (const [id, c] of [["p0", "hearts-14"], ["p1", "hearts-9"], ["p2", "hearts-11"], ["p3", "hearts-10"]] as const) s = play(s, id, c)
    expect(s.lastTrick?.winnerId).toBe("p2")
    let t = table([["clubs-10"], ["clubs-14"], ["clubs-13"], ["diamonds-14"]], { trump: "spades" })
    for (const [id, c] of [["p0", "clubs-10"], ["p1", "clubs-14"], ["p2", "clubs-13"], ["p3", "diamonds-14"]] as const) t = play(t, id, c)
    expect(t.lastTrick?.winnerId).toBe("p1")
  })

  it("scores 162 a round, 252 for a capot, and announces belote and rebelote", () => {
    for (let seed = 0; seed < 40; seed++) {
      const s = belote.debug!.round!(belote.setup({ players: players(), options: {}, seed })) as State
      const total = s.teams[0].pointsPerRound[0]! + s.teams[1].pointsPerRound[0]!
      // 162 a round, 252 for a capot, 20 more for the belote; a tie leaves the taker's team its belote alone
      const tie = s.teams[0].pointsPerRound[0] !== 0 && s.teams[1].pointsPerRound[0] !== 0 && ![ROUND_POINTS, ROUND_POINTS + 20].includes(total)
      if (!tie) expect([ROUND_POINTS, ROUND_POINTS + 20, CAPOT, CAPOT + 20]).toContain(total)
    }
    // belote: the king then the queen of trumps by the same player
    const s0 = table([["hearts-13", "hearts-12"], ["spades-7", "spades-8"], ["spades-9", "spades-10"], ["clubs-7", "clubs-8"]], {
      belote: { seat: 0, played: 0 },
      tricksPlayed: 6,
      teams: [
        { taken: [], tricks: 6, pointsPerRound: [] },
        { taken: [], tricks: 0, pointsPerRound: [] },
      ],
    })
    let s = play(s0, "p0", "hearts-13")
    s = play(play(play(s, "p1", "spades-7"), "p2", "spades-9"), "p3", "clubs-7")
    expect(s.belote?.played).toBe(1)
    s = play(s, "p0", "hearts-12")
    s = play(play(play(s, "p1", "spades-8"), "p2", "spades-10"), "p3", "clubs-8")
    // p0's team took every trick of this made-up round: a capot and the belote
    expect(s.teams[0].pointsPerRound.at(-1)).toBe(CAPOT + 20)
    expect(s.teams[1].pointsPerRound.at(-1)).toBe(0)
  })

  it("puts the taker's team 'dedans' when it scores less: the defence scores 162 and its belote", () => {
    // the taker (p0) loses both tricks; the other team took the rest already
    const s0 = table([["clubs-7", "clubs-8"], ["clubs-14", "clubs-10"], ["spades-7", "spades-8"], ["diamonds-7", "diamonds-8"]], {
      tricksPlayed: 6,
      teams: [
        { taken: [card("spades-14")], tricks: 1, pointsPerRound: [] },
        { taken: [card("hearts-11"), card("hearts-9")], tricks: 5, pointsPerRound: [] },
      ],
    })
    let s = play(play(play(play(s0, "p0", "clubs-7"), "p1", "clubs-14"), "p2", "spades-7"), "p3", "diamonds-7")
    s = play(play(play(play(s, "p1", "clubs-10"), "p2", "spades-8"), "p3", "diamonds-8"), "p0", "clubs-8")
    expect(s.teams.map((t) => t.pointsPerRound.at(-1))).toEqual([0, ROUND_POINTS])
  })

  it("plays whole games to the target, the higher team total winning, both partners together", () => {
    for (let seed = 0; seed < 16; seed++) {
      const target = seed % 2 === 0 ? 500 : 1000
      const ended = playOn(belote, belote.setup({ players: players(), options: { target }, seed }), 20000)
      expect(ended.phase).toBe("over")
      const view = belote.view(ended, "p0")
      const [a, b] = view.teams.map((t) => t.points)
      expect(Math.max(a!, b!)).toBeGreaterThanOrEqual(target)
      expect(a).not.toBe(b)
      const winners = view.results!.winners.sort()
      expect(winners).toEqual(a! > b! ? ["p0", "p2"] : ["p1", "p3"])
      expect(view.sharedScores.map((t) => t.score)).toEqual([a, b])
    }
  })

  it("carries no text in its options or score lines", () => {
    for (const [key, def] of Object.entries(belote.options)) {
      expect(def, key).not.toHaveProperty("label")
      expect(def, key).not.toHaveProperty("help")
    }
    const ended = playOn(belote, belote.setup({ players: players(), options: { target: 500 }, seed: 3 }), 20000)
    for (const line of belote.view(ended, "p0").results!.players.flatMap((p) => p.detail)) expect(belote.scoreLines).toContain(line.key)
  })

  it("shows only the player's own hand, and the turned card while bidding", () => {
    const s = belote.setup({ players: players(), options: {}, seed: 4 })
    const view = belote.view(s, "p1")
    expect(view.me?.hand).toEqual(s.players[1]!.hand)
    expect(view.turned).toEqual(s.turned)
    for (const c of [...s.players[0]!.hand, ...s.stock]) expect(JSON.stringify(view)).not.toContain(`"${c.id}"`)
    expect(belote.view(s, null).me).toBeNull()
  })

  it("debug commands", () => {
    const s = belote.setup({ players: players(), options: {}, seed: 5 })
    expect(belote.debug!.taken!(s).phase).toBe("playing")
    expect(belote.debug!.turn!(s).lastTrick).not.toBeNull()
    expect(belote.debug!.round!(s).round).toBe(2)
    expect(belote.debug!.over!(s).phase).toBe("over")
  })
})

describe("the break between two rounds", () => {
  const T0 = 1_700_000_000_000
  const ended = () => {
    let s = beginOf(belote, belote.setup({ players: players(), options: {}, seed: 3 }), T0)
    while (s.phase !== "between") s = playFor(belote, s, waitingPlayers(belote, s)[0]!, T0)
    return s
  }

  it("waits for nobody, then its clock lets the next player deal the next round", () => {
    const s = ended()
    expect(waitingPlayers(belote, s)).toEqual([])
    const due = deadlineOf(belote, s)!
    expect(due.at).toBe(T0 + (COUNT_SECONDS + ROUND_BREAK_SECONDS) * 1000)
    const next = belote.apply(s, due.action as Action)
    expect(next.round).toBe(s.round + 1)
    expect(next.phase).toBe("bidding")
    expect(next.dealer).toBe((s.dealer + 1) % s.players.length)
    expect(next.break).toBeUndefined()
  })

  it("is not a player's to end", () => {
    expect(() => belote.apply(ended(), { type: "nextRound", playerId: "p0", at: T0 } as unknown as Action)).toThrow(expect.objectContaining({ code: "INVALID_ACTION" }))
  })
})
