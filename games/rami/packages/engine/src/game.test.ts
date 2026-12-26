import { describe, expect, it } from "vitest"
import { beginOf, deadlineOf, playFor, playOn, ROUND_BREAK_SECONDS, waitingPlayers } from "@pbgo/engine-kit"
import { NOT_OPENED } from "./actions"
import { rami } from "./game"
import { FULL_DECK } from "./machine"
import { meldOf, meldValue } from "./melds"
import { type Card, type State, type Action, COUNT_SECONDS } from "./types"

const players = (n = 3) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` }))
const card = (id: string): Card => {
  if (id.startsWith("joker")) return { id, face: "joker-black", suit: null, rank: null }
  const [suit, rank, copy = "a"] = id.split("-")
  return { id: `${suit}-${rank}-${copy}`, face: `${suit}-${rank}`, suit: suit as Card["suit"], rank: Number(rank) }
}
const cards = (...ids: string[]) => ids.map(card)

/** A table built by hand: p0 to play (drawn already), the stock and discard given */
function table(hands: string[][], patch: Partial<State> = {}): State {
  const base = rami.setup({ players: players(hands.length), options: {}, seed: 1 })
  return {
    ...base,
    players: base.players.map((p, i) => ({ ...p, hand: hands[i]!.map(card) })),
    activePlayer: 0,
    turnStep: "play",
    stock: cards("clubs-2-b", "clubs-3-b"),
    discard: cards("diamonds-9-b"),
    melds: [],
    taken: null,
    ...patch,
  }
}

const ids = (...list: string[]) => list.map((id) => card(id).id)

describe("Rami", () => {
  it("is played by 2 to 6 with 108 cards: 13 each, one turned up on the discard pile", () => {
    expect(FULL_DECK).toHaveLength(108)
    expect(new Set(FULL_DECK.map((c) => c.id)).size).toBe(108)
    expect(() => rami.setup({ players: players(1), options: {}, seed: 1 })).toThrow()
    expect(() => rami.setup({ players: players(7), options: {}, seed: 1 })).toThrow()
    const s = rami.setup({ players: players(4), options: {}, seed: 2 })
    expect(s.players.map((p) => p.hand.length)).toEqual([13, 13, 13, 13])
    expect(s.discard).toHaveLength(1)
    expect(s.stock).toHaveLength(108 - 52 - 1)
    expect(s.activePlayer).toBe(0)
    expect(s.turnStep).toBe("draw")
  })

  it("reads sets and runs, the ace low or high, jokers in the gaps", () => {
    expect(meldOf(cards("hearts-7", "spades-7", "clubs-7"), "p")?.kind).toBe("set")
    expect(meldOf(cards("hearts-7", "hearts-7-b", "clubs-7"), "p")).toBeNull()
    expect(meldOf(cards("hearts-14", "hearts-2", "hearts-3"), "p")?.kind).toBe("run")
    expect(meldOf(cards("hearts-12", "hearts-13", "hearts-14"), "p")?.kind).toBe("run")
    expect(meldOf(cards("hearts-13", "hearts-14", "hearts-2"), "p")).toBeNull()
    const gap = meldOf(cards("spades-5", "joker-1", "spades-7"), "p")!
    expect(gap.cards.map((p) => p.rank)).toEqual([5, 6, 7])
    expect(meldOf(cards("spades-5", "joker-1", "joker-2"), "p")).toBeNull()
    expect(meldValue(meldOf(cards("hearts-14", "hearts-2", "hearts-3"), "p")!)).toBe(6)
    expect(meldValue(meldOf(cards("hearts-12", "hearts-13", "hearts-14"), "p")!)).toBe(31)
  })

  it("draws once a turn, from the stock or the discard pile, then must discard another card than the one taken", () => {
    const s0 = rami.setup({ players: players(2), options: {}, seed: 5 })
    const top = s0.discard[0]!
    expect(() => rami.apply(s0, { type: "discard", playerId: "p0", cardId: s0.players[0]!.hand[0]!.id })).toThrow(expect.objectContaining({ code: "DRAW_FIRST" }))
    const s = rami.apply(s0, { type: "draw", playerId: "p0", from: "discard" })
    expect(s.players[0]!.hand).toHaveLength(14)
    expect(() => rami.apply(s, { type: "draw", playerId: "p0", from: "stock" })).toThrow(expect.objectContaining({ code: "ALREADY_DREW" }))
    expect(() => rami.apply(s, { type: "discard", playerId: "p0", cardId: top.id })).toThrow(expect.objectContaining({ code: "TAKEN_FROM_DISCARD" }))
    const other = s.players[0]!.hand.find((c) => c.id !== top.id)!
    const next = rami.apply(s, { type: "discard", playerId: "p0", cardId: other.id })
    expect(next.activePlayer).toBe(1)
    expect(next.turnStep).toBe("draw")
    expect(next.discard[next.discard.length - 1]!.id).toBe(other.id)
  })

  it("opens with melds worth 51 together, then lays off on any meld", () => {
    const s0 = table([["hearts-10", "spades-10", "clubs-10", "diamonds-12", "diamonds-13", "diamonds-14", "hearts-4", "clubs-9"], ["spades-2"]])
    expect(() => rami.apply(s0, { type: "meld", playerId: "p0", groups: [ids("hearts-10", "spades-10", "clubs-10")] })).toThrow(expect.objectContaining({ code: "OPENING_TOO_LOW" }))
    expect(() => rami.apply(s0, { type: "layOff", playerId: "p0", cardId: card("hearts-4").id, meld: 0 })).toThrow(expect.objectContaining({ code: "OPEN_FIRST" }))
    let s = rami.apply(s0, { type: "meld", playerId: "p0", groups: [ids("hearts-10", "spades-10", "clubs-10"), ids("diamonds-12", "diamonds-13", "diamonds-14")] })
    expect(s.players[0]!.opened).toBe(true)
    expect(s.melds).toHaveLength(2)
    expect(() => rami.apply(s, { type: "layOff", playerId: "p0", cardId: card("hearts-4").id, meld: 0 })).toThrow(expect.objectContaining({ code: "DOES_NOT_FIT" }))
    s = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hand: [...p.hand, card("diamonds-11"), card("diamonds-10")] } : p)) }
    s = rami.apply(s, { type: "layOff", playerId: "p0", cardId: card("diamonds-11").id, meld: 1 })
    s = rami.apply(s, { type: "layOff", playerId: "p0", cardId: card("diamonds-10").id, meld: 1 })
    expect(s.melds[1]!.cards.map((p) => p.rank)).toEqual([10, 11, 12, 13, 14])
  })

  it("lets a player take a joker of the table by putting the card it stands for in its place", () => {
    const run = meldOf(cards("spades-5", "joker-1", "spades-7"), "p1")!
    const s0 = table([["spades-6", "hearts-2", "hearts-3"], ["clubs-4"]], { melds: [run] })
    const opened = { ...s0, players: s0.players.map((p) => ({ ...p, opened: true })) }
    const s = rami.apply(opened, { type: "layOff", playerId: "p0", cardId: card("spades-6").id, meld: 0, joker: true })
    expect(s.melds[0]!.cards.map((p) => p.card.id)).toEqual(ids("spades-5", "spades-6", "spades-7"))
    expect(s.players[0]!.hand.some((c) => c.id === "joker-1")).toBe(true)
    expect(() => rami.apply(opened, { type: "layOff", playerId: "p0", cardId: card("hearts-2").id, meld: 0, joker: true })).toThrow(expect.objectContaining({ code: "NO_JOKER_TO_TAKE" }))
  })

  it("ends the round when a player goes out: the others pay their hand, 100 when they never opened", () => {
    const base = table([["clubs-9"], ["hearts-14", "joker-2", "spades-12"], ["spades-3"]])
    const s0 = { ...base, players: base.players.map((p, i) => ({ ...p, opened: i !== 2 })) }
    const s = rami.apply(s0, { type: "discard", playerId: "p0", cardId: card("clubs-9").id })
    expect(s.players.map((p) => p.penalties)).toEqual([[0], [11 + 20 + 10], [NOT_OPENED]])
    expect(s.round).toBe(2)
    expect(s.players.every((p) => p.hand.length === 13 && !p.opened)).toBe(true)
  })

  it("turns the discard pile into a new stock once a round, and ends the round with nobody out the next time the stock runs out", () => {
    const base = table([["clubs-9", "hearts-2"], ["spades-5", "joker-1"]], { stock: [], discard: cards("diamonds-9-b", "diamonds-8-b") })
    const s0 = { ...base, players: base.players.map((p) => ({ ...p, opened: true })) }
    const s1 = rami.apply(s0, { type: "discard", playerId: "p0", cardId: card("clubs-9").id })
    expect(s1.restocks).toBe(1)
    expect(s1.stock).toHaveLength(2)
    expect(s1.discard.map((c) => c.id)).toEqual(ids("clubs-9"))
    const s2 = { ...s1, stock: [] as Card[] }
    let s = rami.apply(s2, { type: "draw", playerId: "p1", from: "discard" })
    s = rami.apply(s, { type: "discard", playerId: "p1", cardId: card("spades-5").id })
    expect(s.round).toBe(2)
    expect(s.players.map((p) => p.penalties)).toEqual([[2], [9 + 20]])
  })

  it("plays whole games to the target, the lowest total winning", () => {
    for (const n of [2, 4, 6]) {
      const ended = playOn(rami, rami.setup({ players: players(n), options: { target: 100 }, seed: n }), 50000)
      expect(ended.phase).toBe("over")
      const res = rami.view(ended, null).results!
      const totals = res.players.map((p) => p.total)
      expect(Math.max(...totals)).toBeGreaterThanOrEqual(100)
      expect(res.winners).toContain(res.players[0]!.playerId)
      expect(totals[0]).toBe(Math.min(...totals))
    }
  })

  it("shows only the player's own hand and the top of the discard pile", () => {
    const s = rami.setup({ players: players(3), options: {}, seed: 7 })
    const v = rami.view(s, "p1")
    expect(v.me!.hand).toHaveLength(13)
    expect(v.players.map((p) => p.cardCount)).toEqual([13, 13, 13])
    expect(v.discardTop!.id).toBe(s.discard[0]!.id)
    expect(JSON.stringify(v)).not.toContain(s.players[0]!.hand[0]!.id + '"')
    expect(rami.view(s, null).me).toBeNull()
  })

  it("debug commands", () => {
    const s = rami.setup({ players: players(3), options: {}, seed: 9 })
    expect(rami.debug!.round!(s).round).toBe(2)
    expect(rami.debug!.over!(s).phase).toBe("over")
  })
})

describe("the melds a player lays at once", () => {
  it("are found whatever the order the cards were picked in", async () => {
    const { partitionMelds } = await import("./melds")
    const found = partitionMelds(cards("hearts-5", "spades-9", "hearts-7", "clubs-9", "joker-1", "hearts-6", "diamonds-9"))!
    expect(found).not.toBeNull()
    expect(found.flat()).toHaveLength(7)
    expect(partitionMelds(cards("hearts-5", "spades-9", "hearts-7"))).toBeNull()
  })
})

describe("the break between two rounds", () => {
  const T0 = 1_700_000_000_000
  const ended = () => {
    let s = beginOf(rami, rami.setup({ players: players(), options: {}, seed: 3 }), T0)
    while (s.phase !== "between") s = playFor(rami, s, waitingPlayers(rami, s)[0]!, T0)
    return s
  }

  it("waits for nobody, then its clock lets the next player deal the next round", () => {
    const s = ended()
    expect(waitingPlayers(rami, s)).toEqual([])
    const due = deadlineOf(rami, s)!
    expect(due.at).toBe(T0 + (COUNT_SECONDS + ROUND_BREAK_SECONDS) * 1000)
    const next = rami.apply(s, due.action as Action)
    expect(next.round).toBe(s.round + 1)
    expect(next.phase).toBe("playing")
    expect(next.dealer).toBe((s.dealer + 1) % s.players.length)
    expect(next.break).toBeUndefined()
  })

  it("is not a player's to end", () => {
    expect(() => rami.apply(ended(), { type: "nextRound", playerId: "p0", at: T0 } as unknown as Action)).toThrow(expect.objectContaining({ code: "INVALID_ACTION" }))
  })
})
