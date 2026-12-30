import { describe, expect, it } from "vitest"
import { beginOf, deadlineOf, playFor, playOn, ROUND_BREAK_SECONDS, waitingPlayers } from "@pbgo/engine-kit"
import { discardable } from "./actions"
import { tarot } from "./game"
import { FULL_DECK, halvesOf, isBout, totalOf } from "./machine"
import { legalCards, winningPlay } from "./rules"
import { type Card, type State, type Action, COUNT_SECONDS } from "./types"

const players = (n = 4) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` }))
const card = (id: string): Card => {
  if (id === "excuse") return { id, suit: "excuse", rank: 0 }
  const [suit, rank] = id.split("-")
  return { id, suit: suit as Card["suit"], rank: Number(rank) }
}

/** A table in the middle of a round, built by hand: p0 took a garde */
function table(hands: string[][], patch: Partial<State> = {}): State {
  const base = tarot.setup({ players: players(hands.length), options: {}, seed: 1 })
  return {
    ...base,
    phase: "playing",
    chien: [],
    players: base.players.map((p, i) => ({ ...p, hand: hands[i]!.map(card) })),
    activePlayer: 0,
    contract: "garde",
    taker: 0,
    trick: [],
    tricksPlayed: 0,
    ...patch,
  }
}

const play = (s: State, playerId: string, cardId: string) => tarot.apply(s, { type: "playCard", playerId, cardId })
const say = (s: State, playerId: string, said: string) => tarot.apply(s, { type: "bid", playerId, said } as never)

describe("Tarot", () => {
  it("has 78 cards worth 91 points, with 3 bouts", () => {
    expect(FULL_DECK).toHaveLength(78)
    expect(new Set(FULL_DECK.map((c) => c.id)).size).toBe(78)
    expect(FULL_DECK.reduce((sum, c) => sum + halvesOf(c), 0)).toBe(182)
    expect(FULL_DECK.filter(isBout).map((c) => c.id).sort()).toEqual(["excuse", "trump-1", "trump-21"])
  })

  it("deals 24 cards at 3, 18 at 4, 15 at 5, and a chien of 6, 6 and 3", () => {
    for (const [n, hand, chien] of [
      [3, 24, 6],
      [4, 18, 6],
      [5, 15, 3],
    ] as const) {
      const s = tarot.setup({ players: players(n), options: {}, seed: n })
      expect(s.players.every((p) => p.hand.length === hand)).toBe(true)
      expect(s.chien).toHaveLength(chien)
      expect(s.phase).toBe("bidding")
      expect(s.activePlayer).toBe(0)
    }
    expect(() => tarot.setup({ players: players(2), options: {}, seed: 1 })).toThrow()
    expect(() => tarot.setup({ players: players(6), options: {}, seed: 1 })).toThrow()
  })

  it("asks each player once for a higher contract, gives the chien to the taker of a garde, who puts 6 cards aside", () => {
    let s = tarot.setup({ players: players(), options: {}, seed: 7 })
    s = say(s, "p0", "petite")
    expect(() => say(s, "p1", "petite")).toThrow("INVALID_BID")
    s = say(s, "p1", "garde")
    s = say(s, "p2", "pass")
    s = say(s, "p3", "pass")
    expect(s.phase).toBe("discarding")
    expect(s.taker).toBe(1)
    expect(s.contract).toBe("garde")
    expect(s.players[1]!.hand).toHaveLength(24)
    expect(tarot.view(s, "p3").chien.cards).toHaveLength(6)
    const king = s.players[1]!.hand.find((c) => c.rank === 14 && c.suit !== "trump")
    const allowed = discardable(s.players[1]!.hand, 6)
    if (king) expect(() => tarot.apply(s, { type: "discard", playerId: "p1", cardIds: [king.id, ...allowed.slice(0, 5).map((c) => c.id)] })).toThrow("INVALID_DISCARD")
    s = tarot.apply(s, { type: "discard", playerId: "p1", cardIds: allowed.slice(0, 6).map((c) => c.id) })
    // the taker is asked about a chelem before the first trick
    expect(s.phase).toBe("slam")
    expect(s.aside).toHaveLength(6)
    expect(s.players[1]!.hand).toHaveLength(18)
    expect(s.activePlayer).toBe(1)
    s = tarot.apply(s, { type: "slam", playerId: "p1", announce: false } as never)
    expect(s.phase).toBe("playing")
    expect(s.activePlayer).toBe(0)
  })

  it("deals again when all pass, and keeps the chien unseen for a garde sans", () => {
    let s = tarot.setup({ players: players(3), options: {}, seed: 8 })
    for (const id of ["p0", "p1", "p2"]) s = say(s, id, "pass")
    expect(s.round).toBe(1)
    expect(s.dealer).toBe(0)
    expect(s.activePlayer).toBe(1)
    s = say(s, "p1", "gardeSans")
    s = say(s, "p2", "pass")
    s = say(s, "p0", "pass")
    // the taker is asked about a chelem before the first trick
    expect(s.phase).toBe("slam")
    expect(s.aside).toHaveLength(6)
    expect(s.players[1]!.hand).toHaveLength(24)
    expect(tarot.view(s, "p1").chien.cards).toBeNull()
  })

  it("makes a player follow suit, else trump, higher when they can; the excuse goes at any time", () => {
    const s = table([["hearts-14"], ["hearts-3", "trump-5", "excuse"], ["trump-2", "trump-9", "clubs-1"], ["spades-1", "clubs-2"]], {
      trick: [
        { playerId: "p3", card: card("hearts-5") },
        { playerId: "p0", card: card("trump-7") },
      ],
    })
    expect(legalCards(s, 1).map((c) => c.id)).toEqual(["hearts-3", "excuse"])
    expect(legalCards(s, 2).map((c) => c.id)).toEqual(["trump-9"])
    expect(legalCards(s, 3).map((c) => c.id)).toEqual(["spades-1", "clubs-2"])
    const low = table([[], [], ["trump-2", "clubs-1"]], { trick: [{ playerId: "p0", card: card("trump-7") }] })
    expect(legalCards(low, 2).map((c) => c.id)).toEqual(["trump-2"])
  })

  it("gives a trick to the highest trump, else the highest card of the suit led; the excuse never wins", () => {
    expect(
      winningPlay([
        { playerId: "a", card: card("excuse") },
        { playerId: "b", card: card("clubs-3") },
        { playerId: "c", card: card("clubs-14") },
        { playerId: "d", card: card("hearts-13") },
      ]).playerId,
    ).toBe("c")
    expect(
      winningPlay([
        { playerId: "a", card: card("clubs-14") },
        { playerId: "b", card: card("trump-1") },
        { playerId: "c", card: card("trump-4") },
      ]).playerId,
    ).toBe("c")
  })

  it("keeps the excuse with its player's side, who gives a half point for it", () => {
    let s = table([["clubs-14", "clubs-2"], ["excuse", "clubs-3"], ["clubs-5", "clubs-4"], ["clubs-6", "clubs-7"]])
    s = play(s, "p0", "clubs-14")
    s = play(s, "p1", "excuse")
    s = play(s, "p2", "clubs-5")
    s = play(s, "p3", "clubs-6")
    expect(s.players[0]!.taken.map((c) => c.id).sort()).toEqual(["clubs-14", "clubs-5", "clubs-6"])
    expect(s.players[1]!.taken.map((c) => c.id)).toEqual(["excuse"])
    expect(s.excuse).toEqual({ owner: 1, winner: 0 })
  })

  it("scores the round: 25 plus the points over the need, times the contract, paid by each defender", () => {
    // p0 takes all 78 cards, the 3 bouts among them (needs 36): 91 points, made by 55; the petit falls in the last trick
    const rest = FULL_DECK.filter((c) => !["trump-21", "trump-1"].includes(c.id))
    const s0 = table([["trump-21", "trump-1"], ["clubs-2", "clubs-3"], ["clubs-4", "clubs-5"], ["clubs-6", "clubs-7"]])
    const s = {
      ...s0,
      players: s0.players.map((p, i) => ({ ...p, taken: i === 0 ? rest.filter((c) => !["clubs-2", "clubs-3", "clubs-4", "clubs-5", "clubs-6", "clubs-7"].includes(c.id)) : [] })),
    }
    let t = play(s, "p0", "trump-21")
    t = play(t, "p1", "clubs-2")
    t = play(t, "p2", "clubs-4")
    t = play(t, "p3", "clubs-6")
    t = play(t, "p0", "trump-1")
    t = play(t, "p1", "clubs-3")
    t = play(t, "p2", "clubs-5")
    t = play(t, "p3", "clubs-7")
    // (25 + 55) × 2 + 10 × 2 = 180, and 200 for a chelem made unannounced (p0 won every trick): 380 from each defender
    expect(t.players.map((p) => p.scores[0])).toEqual([1140, -380, -380, -380])
    expect(t.round).toBe(2)
  })

  it("calls a king at 5: its holder is the secret partner, known once it is played", () => {
    let s = tarot.setup({ players: players(5), options: {}, seed: 11 })
    s = say(s, "p0", "garde")
    for (const id of ["p1", "p2", "p3", "p4"]) s = say(s, id, "pass")
    expect(s.phase).toBe("calling")
    const calls = tarot.view(s, "p0")
    expect(calls.takerId).toBe("p0")
    const king = ["clubs-14", "diamonds-14", "spades-14", "hearts-14"].find((id) => !s.players[0]!.hand.some((c) => c.id === id))!
    s = tarot.apply(s, { type: "call", playerId: "p0", cardId: king })
    expect(s.phase).toBe("discarding")
    const holder = s.players.findIndex((p) => p.hand.some((c) => c.id === king))
    if (holder > 0) {
      expect(s.partner).toBe(holder)
      expect(tarot.view(s, s.players[holder]!.id).partnerId).toBe(s.players[holder]!.id)
      expect(tarot.view(s, "p0").partnerId).toBeNull()
    }
  })

  it("plays whole games at 3, 4 and 5 to the end, the totals adding up to 0", () => {
    for (const n of [3, 4, 5]) {
      for (const seed of [1, 2, 3]) {
        const ended = playOn(tarot, tarot.setup({ players: players(n), options: { rounds: 4 }, seed: seed * 10 + n }), 20000)
        expect(ended.phase).toBe("over")
        expect(ended.players.every((p) => p.scores.length === 4)).toBe(true)
        expect(ended.players.reduce((sum, p) => sum + totalOf(p.scores), 0)).toBe(0)
        const view = tarot.view(ended, "p0")
        expect(view.results!.winners.length).toBeGreaterThan(0)
      }
    }
  })

  it("carries no text in its options or score lines", () => {
    for (const [key, def] of Object.entries(tarot.options)) {
      expect(def, key).not.toHaveProperty("label")
      expect(def, key).not.toHaveProperty("help")
    }
    const ended = playOn(tarot, tarot.setup({ players: players(), options: { rounds: 3 }, seed: 3 }), 20000)
    for (const line of tarot.view(ended, "p0").results!.players.flatMap((p) => p.detail)) expect(tarot.scoreLines).toContain(line.key)
  })

  it("shows only the player's own hand, and the chien only when the taker takes it", () => {
    const s = tarot.setup({ players: players(), options: {}, seed: 4 })
    const view = tarot.view(s, "p1")
    expect(view.me?.hand).toEqual(s.players[1]!.hand)
    for (const c of [...s.players[0]!.hand, ...s.chien]) expect(JSON.stringify(view)).not.toContain(`"${c.id}"`)
    expect(tarot.view(s, null).me).toBeNull()
  })

  it("debug commands", () => {
    const s = tarot.setup({ players: players(), options: {}, seed: 5 })
    expect(tarot.debug!.taken!(s).phase).not.toBe("bidding")
    expect(tarot.debug!.playing!(s).phase).toBe("playing")
    expect(tarot.debug!.turn!(s).lastTrick).not.toBeNull()
    expect(tarot.debug!.round!(s).round).toBe(2)
    expect(tarot.debug!.over!(s).phase).toBe("over")
  })
})

describe("the poignée and the chelem", () => {
  const trumps = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `trump-${from + i}`)
  const show = (s: State, playerId: string, cardIds: string[]) => tarot.apply(s, { type: "handful", playerId, cardIds } as never)

  it("lets a player show 10, 13 or 15 trumps at 4 before their first card, once, and shows them to all", () => {
    const s = table([[...trumps(1, 10), "clubs-2"], ["clubs-3", "clubs-4"], ["clubs-5", "clubs-6"], ["clubs-7", "clubs-8"]])
    expect(tarot.view(s, "p0").me!.handfuls).toEqual(["simple"])
    expect(() => show(s, "p0", trumps(1, 9))).toThrow("INVALID_HANDFUL")
    expect(() => show(s, "p0", [...trumps(1, 9), "clubs-2"])).toThrow("INVALID_HANDFUL")
    const t = show(s, "p0", trumps(1, 10))
    expect(tarot.view(t, "p1").handfuls).toEqual([{ playerId: "p0", level: "simple", cards: trumps(1, 10).map(card) }])
    expect(tarot.view(t, "p0").me!.handfuls).toEqual([])
    expect(() => show(t, "p0", trumps(1, 10))).toThrow()
    // once a card is played, it is too late
    const u = play(t, "p0", "trump-10")
    expect(() => show({ ...u, activePlayer: 0 }, "p0", trumps(1, 9))).toThrow()
  })

  it("takes the excuse for a trump only when all the player's trumps are shown", () => {
    const s = table([[...trumps(1, 10), "excuse"], ["clubs-3", "clubs-4"], ["clubs-5", "clubs-6"], ["clubs-7", "clubs-8"]])
    expect(() => show(s, "p0", [...trumps(1, 9), "excuse"])).toThrow("INVALID_HANDFUL")
    const t = table([[...trumps(1, 9), "excuse", "clubs-2"], ["clubs-3", "clubs-4"], ["clubs-5", "clubs-6"], ["clubs-7", "clubs-8"]])
    expect(show(t, "p0", [...trumps(1, 9), "excuse"]).handfuls).toHaveLength(1)
  })

  it("gives the poignée to the side that wins the round, whoever showed it, and never multiplies it", () => {
    // p1, a defender, shows a simple poignée; p0 makes its garde: the 20 points go to p0's side, from each defender
    const hands = [["trump-21", "trump-1"], [...trumps(2, 11)], ["clubs-4", "clubs-5"], ["clubs-6", "clubs-7"]]
    const rest = FULL_DECK.filter((c) => !hands.flat().includes(c.id))
    const s0 = table(hands, { activePlayer: 1 })
    const start = { ...s0, players: s0.players.map((p, i) => ({ ...p, taken: i === 0 ? rest : [] })) }
    const round = (shown: boolean) => {
      let t = shown ? show(start, "p1", trumps(2, 11)) : start
      // p1 keeps two of its trumps, so that the round is two tricks long
      t = { ...t, players: t.players.map((p, i) => (i === 1 ? { ...p, hand: [card("trump-2"), card("trump-3")] } : p)) }
      for (const [who, id] of [["p1", "trump-2"], ["p2", "clubs-4"], ["p3", "clubs-6"], ["p0", "trump-21"], ["p0", "trump-1"], ["p1", "trump-3"], ["p2", "clubs-5"], ["p3", "clubs-7"]] as const) t = play(t, who, id)
      return t.players.map((p) => p.scores[0]!)
    }
    const plain = round(false)
    const withHandful = round(true)
    expect(withHandful[0]! - plain[0]!).toBe(60)
    expect(withHandful[1]! - plain[1]!).toBe(-20)
  })

  it("asks the taker about a chelem before the first trick; announced, the taker leads it, and it is worth 400 made, 200 lost missed", () => {
    let s = tarot.setup({ players: players(4), options: {}, seed: 3 })
    s = tarot.debug!.taken!(s)
    while (s.phase !== "slam") s = playFor(tarot, s, waitingPlayers(tarot, s)[0]!)
    expect(waitingPlayers(tarot, s)).toEqual([s.players[s.taker!]!.id])
    const announced = tarot.apply(s, { type: "slam", playerId: s.players[s.taker!]!.id, announce: true } as never)
    expect(announced.phase).toBe("playing")
    expect(announced.activePlayer).toBe(s.taker)
    expect(tarot.view(announced, "p0").slamBy).toBe(s.players[s.taker!]!.id)
    const quiet = tarot.apply(s, { type: "slam", playerId: s.players[s.taker!]!.id, announce: false } as never)
    expect(quiet.activePlayer).toBe((s.dealer + 1) % 4)
    // played to the end, an announced chelem the absent players cannot make costs 200 more than the same round unannounced
    const end = (t: State) => {
      let u = t
      while (u.players[0]!.scores.length === 0) u = playFor(tarot, u, waitingPlayers(tarot, u)[0]!)
      return u.players[u.taker ?? s.taker!]!.scores[0]!
    }
    expect(end(announced)).toBeLessThan(end(quiet))
  })

  it("lets a side that won every trick take the last with the excuse it leads", () => {
    const s = table([["excuse", "trump-5"], ["clubs-3", "clubs-4"], ["clubs-5", "clubs-6"], ["clubs-7", "clubs-8"]], { slam: 0 })
    let t = play(s, "p0", "trump-5")
    t = play(t, "p1", "clubs-3")
    t = play(t, "p2", "clubs-5")
    t = play(t, "p3", "clubs-7")
    t = play(t, "p0", "excuse")
    t = play(t, "p1", "clubs-4")
    t = play(t, "p2", "clubs-6")
    t = play(t, "p3", "clubs-8")
    expect(t.lastTrick!.winnerId).toBe("p0")
  })

  it("leaves the poignée and the chelem out when their options are off", () => {
    let s = tarot.setup({ players: players(4), options: { handful: false, slam: false }, seed: 3 })
    s = tarot.debug!.playing!(s)
    expect(s.phase).toBe("playing")
    expect(tarot.view(s, s.players[s.activePlayer]!.id).me!.handfuls).toEqual([])
  })
})

describe("the break between two rounds", () => {
  const T0 = 1_700_000_000_000
  const ended = () => {
    let s = beginOf(tarot, tarot.setup({ players: players(), options: {}, seed: 3 }), T0)
    while (s.phase !== "between") s = playFor(tarot, s, waitingPlayers(tarot, s)[0]!, T0)
    return s
  }

  it("waits for nobody, then its clock lets the next player deal the next round", () => {
    const s = ended()
    expect(waitingPlayers(tarot, s)).toEqual([])
    const due = deadlineOf(tarot, s)!
    expect(due.at).toBe(T0 + (COUNT_SECONDS + ROUND_BREAK_SECONDS) * 1000)
    const next = tarot.apply(s, due.action as Action)
    expect(next.round).toBe(s.round + 1)
    expect(next.phase).toBe("bidding")
    expect(next.dealer).toBe((s.dealer + 1) % s.players.length)
    expect(next.break).toBeUndefined()
  })

  it("is not a player's to end", () => {
    expect(() => tarot.apply(ended(), { type: "nextRound", playerId: "p0", at: T0 } as unknown as Action)).toThrow(expect.objectContaining({ code: "INVALID_ACTION" }))
  })
})
