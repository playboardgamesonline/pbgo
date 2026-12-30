import { playFor, waitingPlayers } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { type Action, type State, TOTAL, cardNumbered, valueOf } from "./types"

const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` }))
const table = (n = 3, seed = 1, options = {}) => GAME.setup({ players: seats(n), options, seed })
const act = (state: State, playerId: string, action: Record<string, unknown>) => GAME.apply(state, { playerId, ...action } as Action)
const play = (state: State, playerId: string, value: number, pile: number) => act(state, playerId, { type: "play", card: cardNumbered(value), pile })
const refused = (code: string) => expect.objectContaining({ code })
const values = (cards: readonly number[]) => cards.map(valueOf)

/** A table in the middle of a game: what the piles show, the hands, the draw pile. The first seat plays */
function at({ tops = [null, null, null, null], hands, deck = [] }: { tops?: (number | null)[]; hands: number[][]; deck?: number[] }, options = {}): State {
  const s = structuredClone(table(hands.length, 1, options))
  Object.assign(s, { phase: "playing", turn: 0, laid: 0, deck: deck.map(cardNumbered), piles: tops.map((top) => (top === null ? [] : [cardNumbered(top)])) })
  s.players.forEach((player, i) => (player.hand = hands[i]!.map(cardNumbered)))
  return s
}

describe("the deal", () => {
  it("gives 8 cards alone, 7 to two, 6 from three on, and one fewer when the table asks", () => {
    expect([1, 2, 3, 4, 5].map((n) => table(n).players[0]!.hand.length)).toEqual([8, 7, 6, 6, 6])
    expect([1, 2, 5].map((n) => table(n, 1, { smallHands: true }).players[0]!.hand.length)).toEqual([7, 6, 5])
  })

  it("uses the 98 cards, once each", () => {
    const s = table(4)
    const all = values([...s.deck, ...s.players.flatMap(({ hand }) => hand)]).sort((a, b) => a - b)
    expect(all).toEqual(Array.from({ length: 98 }, (_, i) => i + 2))
  })

  it("lets anybody begin, and begins by itself alone", () => {
    const s = table(3)
    expect(waitingPlayers(GAME, s)).toEqual(["p0"])
    const begun = act(s, "p1", { type: "start" })
    expect(waitingPlayers(GAME, begun)).toEqual(["p1"])
    expect(() => act(begun, "p2", { type: "start" })).toThrow(refused("INVALID_PHASE"))
    expect(table(1).phase).toBe("playing")
  })
})

describe("a card on a pile", () => {
  const s = at({ tops: [40, null, 60, null], hands: [[41, 39, 30, 70, 59, 61, 2], [3]], deck: [4, 5, 6, 7] })

  it("goes up on the first two and down on the others, by any step", () => {
    expect(GAME.view(play(s, "p0", 41, 0), "p0").piles[0]).toEqual({ top: cardNumbered(41), under: cardNumbered(40), count: 2 })
    expect(GAME.view(play(s, "p0", 59, 2), "p0").piles[2]!.top).toBe(cardNumbered(59))
    expect(GAME.view(play(s, "p0", 70, 1), "p0").piles[1]!.top).toBe(cardNumbered(70))
    for (const [value, pile] of [[39, 0], [61, 2]] as const) expect(() => play(s, "p0", value, pile)).toThrow(refused("DOES_NOT_FIT"))
  })

  it("goes back by exactly ten, as often as the cards allow", () => {
    expect(GAME.view(play(s, "p0", 30, 0), "p0").piles[0]!.top).toBe(cardNumbered(30))
    expect(GAME.step!(s, { type: "play", playerId: "p0", card: cardNumbered(70), pile: 2 }).events[0]!.event).toMatchObject({ type: "played", jump: true })
  })

  it("is one of the player's hand, on their turn, on a pile of the table", () => {
    expect(() => play(s, "p0", 99, 0)).toThrow(refused("UNKNOWN_CARD"))
    expect(() => play(s, "p1", 3, 1)).toThrow(refused("NOT_YOUR_TURN"))
    for (const pile of [4, -1, "0", null]) expect(() => act(s, "p0", { type: "play", card: cardNumbered(41), pile })).toThrow(refused("INVALID_CHOICE"))
  })
})

describe("a turn", () => {
  const s = at({ hands: [[10, 11, 12, 13], [20, 21]], deck: [50, 51, 52, 53, 54] })

  it("takes two cards at the least, then draws as many as it laid", () => {
    const one = play(s, "p0", 10, 0)
    expect(GAME.view(one, "p0").me!.canEnd).toBe(false)
    expect(() => act(one, "p0", { type: "endTurn" })).toThrow(refused("INVALID_PHASE"))
    const two = play(one, "p0", 11, 0)
    const three = play(two, "p0", 12, 0)
    const ended = act(three, "p0", { type: "endTurn" })
    expect(values(ended.players[0]!.hand)).toEqual([13, 50, 51, 52])
    expect([ended.deck.length, GAME.view(ended, null).activePlayerId]).toEqual([2, "p1"])
  })

  it("takes three for experts", () => {
    const two = play(play({ ...s, options: { ...s.options, expert: true } }, "p0", 10, 0), "p0", 11, 0)
    expect(() => act(two, "p0", { type: "endTurn" })).toThrow(refused("INVALID_PHASE"))
    expect(GAME.view(act(play(two, "p0", 12, 0), "p0", { type: "endTurn" }), null).activePlayerId).toBe("p1")
  })

  it("takes one once the draw pile is empty, and passes over the players with no card", () => {
    const late = at({ hands: [[10, 11], [], [20]] })
    const next = act(play(late, "p0", 10, 0), "p0", { type: "endTurn" })
    expect(GAME.view(next, null).activePlayerId).toBe("p2")
    // An empty hand ends the turn by itself
    expect(GAME.view(play(next, "p2", 20, 0), null).activePlayerId).toBe("p0")
  })
})

describe("the end", () => {
  it("comes at once when the player cannot lay the cards the turn takes", () => {
    const s = at({ tops: [90, 90, 5, 5], hands: [[91, 50, 51], [92, 93]], deck: [60, 61] })
    const after = play(s, "p0", 91, 0)
    expect(after.phase).toBe("over")
    expect(GAME.view(after, null).results).toMatchObject({ coop: "lost", winners: [] })
  })

  it("comes to a player who cannot begin their turn, and not to one who has laid enough", () => {
    const s = at({ tops: [90, 90, 5, 5], hands: [[91, 92, 50], [51, 52]], deck: [60, 61, 62] })
    const two = play(play(s, "p0", 91, 0), "p0", 92, 0)
    expect(two.phase).toBe("playing")
    expect(act(two, "p0", { type: "endTurn" }).phase).toBe("over")
  })

  it("is a win with the 98 cards laid", () => {
    let s = GAME.debug!.lastCards!(table(2)) as State
    s = play(play(s, "p0", 98, 1), "p1", 99, 1)
    expect(GAME.view(s, "p0")).toMatchObject({ phase: "over", placed: TOTAL, results: { coop: "won", winners: ["p0", "p1"] } })
  })
})

describe("what a player says of a pile", () => {
  it("is seen by all, at any time, and goes once their own turn is over", () => {
    let s = at({ hands: [[10, 11, 12], [20, 21, 22]], deck: [50, 51, 52, 53, 54] })
    s = act(s, "p1", { type: "signal", pile: 0, signal: "leave" })
    expect(GAME.view(s, "p0").players[1]!.signals).toEqual(["leave", null, null, null])
    s = act(play(play(s, "p0", 10, 1), "p0", 11, 1), "p0", { type: "endTurn" })
    expect(GAME.view(s, "p0").players[1]!.signals[0]).toBe("leave")
    s = act(play(play(s, "p1", 20, 0), "p1", 21, 0), "p1", { type: "endTurn" })
    expect(GAME.view(s, "p0").players[1]!.signals[0]).toBeNull()
  })

  it("is never a number", () => {
    const s = at({ hands: [[10, 11], [20, 21]] })
    for (const signal of ["42", 42, undefined]) expect(() => act(s, "p1", { type: "signal", pile: 0, signal })).toThrow(refused("INVALID_CHOICE"))
    expect(() => act(s, "nobody", { type: "signal", pile: 0, signal: "leave" })).toThrow(refused("UNKNOWN_PLAYER"))
  })
})

describe("whole games", () => {
  it("end at every table size, with most of the cards laid", () => {
    const placed: number[] = []
    for (let n = 1; n <= 5; n++) {
      for (let seed = 1; seed <= 40; seed++) {
        let s = table(n, seed)
        while (!GAME.isOver(s)) s = playFor(GAME, s, waitingPlayers(GAME, s)[0]!)
        placed.push(GAME.view(s, null).placed)
      }
    }
    expect(Math.min(...placed)).toBeGreaterThan(20)
    expect(placed.reduce((a, b) => a + b, 0) / placed.length).toBeGreaterThan(60)
  })
})
