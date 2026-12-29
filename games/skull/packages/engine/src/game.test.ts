import { playFor, viewLog, waitingPlayers } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { FLOW } from "./flow"
import { GAME } from "./game"
import { discsOf, typeOf } from "./machine"
import { type Action, type DiscType, GOAL, type State } from "./types"

const AT = 1_000_000
const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` }))
/** A table where p0 plays first */
function table(n = 3, seed = 1): State {
  return { ...GAME.setup({ players: seats(n), options: {}, seed }), first: 0 }
}
const send = (state: State, playerId: string, action: Record<string, unknown>) => FLOW.step(state, { playerId, at: AT, ...action } as Action)
const act = (state: State, playerId: string, action: Record<string, unknown>) => send(state, playerId, action).state
const refused = (code: string) => expect.objectContaining({ code })
const inHand = (state: State, playerId: string, type: DiscType) => state.players.find(({ id }) => id === playerId)!.hand.find((id) => typeOf(state, id) === type)!
const place = (state: State, playerId: string, type: DiscType = "flower") => act(state, playerId, { type: "place", disc: inHand(state, playerId, type) })
const bid = (state: State, playerId: string, amount: number) => act(state, playerId, { type: "bid", amount })
const pass = (state: State, playerId: string) => act(state, playerId, { type: "pass" })
const flip = (state: State, playerId: string, owner: string) => act(state, playerId, { type: "flip", owner })
/** The first disc of each seat, in seat order */
const placed = (state: State, ...types: DiscType[]) => types.reduce((s, type, i) => place(s, `p${i}`, type), state)
const next = (state: State) => {
  const deadline = GAME.nextDeadline!(state)!
  return GAME.apply(state, deadline.action)
}
/** p0 names `amount` and everybody else passes */
const challenged = (state: State, amount: number) => {
  let s = bid(state, "p0", amount)
  while (s.stage.kind === "bid") s = pass(s, waitingPlayers(GAME, s)[0]!)
  return s
}
/** Leaves a player with these discs alone */
function left(state: State, seat: number, ...types: DiscType[]): State {
  const s = structuredClone(state)
  const player = s.players[seat]!
  const kept: number[] = []
  for (const type of types) kept.push(player.hand.find((id) => typeOf(s, id) === type && !kept.includes(id))!)
  player.hand = kept
  return s
}

describe("the start of a round", () => {
  it("gives each player three flowers and a skull, and waits for a first disc of everybody, in any order", () => {
    let s = table(4)
    for (const player of s.players) expect(player.hand.map((id) => typeOf(s, id)).sort()).toEqual(["flower", "flower", "flower", "skull"])
    expect(waitingPlayers(GAME, s)).toEqual(["p0", "p1", "p2", "p3"])
    s = place(place(s, "p2"), "p0", "skull")
    expect(waitingPlayers(GAME, s)).toEqual(["p1", "p3"])
    expect(() => place(s, "p2")).toThrow(refused("NOT_YOUR_TURN"))
    expect(() => bid(s, "p1", 1)).toThrow(refused("INVALID_PHASE"))
    s = place(place(s, "p1"), "p3")
    expect(s.stage).toEqual({ kind: "turn", seat: 0 })
  })

  it("refuses a disc that is not in the player's hand", () => {
    const s = table()
    for (const disc of [s.players[1]!.hand[0], 0, "1", null]) expect(() => act(s, "p0", { type: "place", disc })).toThrow(refused("INVALID_CHOICE"))
  })
})

describe("discs and bids", () => {
  const start = () => placed(table(), "flower", "flower", "skull")

  it("goes clockwise, a disc on top or a number, up to the discs on the table", () => {
    let s = place(start(), "p0")
    expect(s.stage).toEqual({ kind: "turn", seat: 1 })
    expect(() => pass(s, "p1")).toThrow(refused("INVALID_PHASE"))
    for (const amount of [0, 5, 1.5, "2"]) expect(() => act(s, "p1", { type: "bid", amount })).toThrow(refused("INVALID_NUMBER"))
    s = bid(s, "p1", 2)
    expect(s.stage).toEqual({ kind: "bid", seat: 2, bid: 2, bidder: 1 })
    expect(() => place(s, "p2")).toThrow(refused("INVALID_PHASE"))
    expect(() => bid(s, "p2", 2)).toThrow(refused("INVALID_NUMBER"))
  })

  it("asks a player with no disc left to bid", () => {
    let s = left(table(), 0, "flower")
    s = placed(s, "flower", "flower", "flower")
    expect(GAME.view(s, "p0").moves).toMatchObject({ place: false, bid: { min: 1, max: 3 } })
  })

  it("ends the bidding once everybody else has passed, and skips whoever passed", () => {
    let s = pass(bid(place(start(), "p0"), "p1", 1), "p2")
    s = bid(s, "p0", 2)
    expect(s.stage).toMatchObject({ kind: "bid", seat: 1 })
    s = bid(s, "p1", 3)
    expect(s.stage).toMatchObject({ kind: "bid", seat: 0 })
    s = pass(s, "p0")
    expect(s.stage).toEqual({ kind: "challenge", seat: 1, bid: 3 })
  })

  it("starts the challenge at once on a bid of every disc", () => {
    expect(bid(start(), "p0", 3).stage).toEqual({ kind: "challenge", seat: 0, bid: 3 })
  })
})

describe("a challenge", () => {
  it("turns the challenger's own discs over first, from the top, then any top disc", () => {
    let s = placed(table(), "skull", "flower", "flower")
    s = place(place(place(s, "p0"), "p1"), "p2")
    s = challenged(s, 4)
    expect(GAME.view(s, "p0").moves!.flip).toEqual(["p0"])
    expect(() => flip(s, "p0", "p1")).toThrow(refused("INVALID_CHOICE"))
    s = flip(s, "p0", "p0")
    expect(GAME.view(s, "p1").players[0]!.stack.map(({ type }) => type)).toEqual([null, "flower"])
    expect(flip(s, "p0", "p0").stage).toEqual({ kind: "discard", seat: 0 })
  })

  it("is won with as many flowers as named: the mat turns over, and the challenger starts again", () => {
    let s = challenged(placed(table(), "flower", "flower", "skull"), 2)
    s = flip(s, "p0", "p0")
    expect(GAME.view(s, "p0").moves!.flip).toEqual(["p1", "p2"])
    s = flip(s, "p0", "p1")
    expect(s.players[0]!.wins).toBe(1)
    expect(waitingPlayers(GAME, s)).toEqual([])
    s = next(s)
    expect([s.round, s.first, s.stage]).toEqual([2, 0, { kind: "place" }])
    expect(s.players.every(({ hand, stack, up }) => hand.length === 4 && stack.length === 0 && up === 0)).toBe(true)
  })

  it("wins the game the second time", () => {
    const s = structuredClone(challenged(placed(table(), "flower", "flower", "skull"), 1))
    s.players[0]!.wins = GOAL - 1
    const won = flip(s, "p0", "p0")
    expect(won.stage).toEqual({ kind: "over", winner: 0 })
    expect(GAME.view(won, null).results).toMatchObject({ winners: ["p0"], players: [{ playerId: "p0", total: 2, rank: 1 }, { rank: 2 }, { rank: 2 }] })
  })

  it("lost on another player's skull takes a disc at random, which the challenger alone knows", () => {
    const taken = new Set<DiscType>()
    for (let seed = 1; seed <= 20; seed++) {
      let s = flip(challenged(placed(table(3, seed), "flower", "flower", "skull"), 2), "p0", "p0")
      const { state, events } = send(s, "p0", { type: "flip", owner: "p2" })
      const told = (id: string | null) => viewLog(events, id).find((event) => event.type === "lost")
      expect(told("p1")).toEqual({ type: "lost", playerId: "p0", by: "p2", disc: null })
      expect(GAME.view(state, "p2").players[0]!.discs).toBe(3)
      expect(GAME.view(state, "p2").me!.lost).toBeNull()
      taken.add(GAME.view(state, "p0").me!.lost!.type)
      expect(told("p0")).toEqual({ type: "lost", playerId: "p0", by: "p2", disc: GAME.view(state, "p0").me!.lost!.type })
      s = next(state)
      expect([s.first, s.players[0]!.hand.length, s.players[2]!.hand.length]).toEqual([0, 3, 4])
    }
    expect([...taken].sort()).toEqual(["flower", "skull"])
  })

  it("lost on one's own skull lets the challenger choose the disc", () => {
    const s = flip(challenged(placed(table(), "skull", "flower", "flower"), 1), "p0", "p0")
    expect(waitingPlayers(GAME, s)).toEqual(["p0"])
    for (const disc of ["flower", s.players[1]!.hand[0]]) expect(() => act(s, "p0", { type: "discard", disc })).toThrow(refused("INVALID_CHOICE"))
    const mine = discsOf(s.players[0]!)
    // The very disc picked is the one that goes, whichever of the flowers it is
    for (const disc of mine) expect(GAME.view(act(s, "p0", { type: "discard", disc }), "p0").me!.lost).toEqual({ id: disc, type: typeOf(s, disc) })
    const kept = (type: DiscType) => {
      const after = next(act(s, "p0", { type: "discard", disc: mine.find((id) => typeOf(s, id) === type)! }))
      return after.players[0]!.hand.map((id) => typeOf(after, id)).sort()
    }
    expect(kept("skull")).toEqual(["flower", "flower", "flower"])
    expect(kept("flower")).toEqual(["flower", "flower", "skull"])
  })
})

describe("a player with no disc left", () => {
  it("is out, and the owner of the skull starts", () => {
    let s = left(table(4), 0, "flower")
    s = challenged(placed(s, "flower", "flower", "skull", "flower"), 2)
    s = next(flip(flip(s, "p0", "p0"), "p0", "p2"))
    expect(s.first).toBe(2)
    expect(waitingPlayers(GAME, s)).toEqual(["p1", "p2", "p3"])
    s = place(place(place(s, "p1"), "p2"), "p3")
    s = place(place(s, "p2"), "p3")
    expect(s.stage).toEqual({ kind: "turn", seat: 1 })
    expect(GAME.view(s, "p0")).toMatchObject({ moves: null, me: { hand: [] } })
  })

  it("chooses who starts when it was their own skull", () => {
    let s = left(table(4), 0, "skull")
    s = flip(challenged(placed(s, "skull", "flower", "flower", "flower"), 1), "p0", "p0")
    expect(GAME.view(s, "p0").moves!.starter).toEqual(["p1", "p2", "p3"])
    expect(() => act(s, "p0", { type: "starter", starter: "p0" })).toThrow(refused("INVALID_CHOICE"))
    s = next(act(s, "p0", { type: "starter", starter: "p3" }))
    expect(s.first).toBe(3)
  })

  it("leaves the victory to the last one in the game", () => {
    const s = left(table(), 0, "skull")
    s.players[1]!.hand = []
    const over = flip(bid(place(place(s, "p0", "skull"), "p2"), "p0", 2), "p0", "p0")
    expect(over.stage).toEqual({ kind: "over", winner: 2 })
    expect(GAME.view(over, null).results!.winners).toEqual(["p2"])
  })
})

describe("what is secret", () => {
  it("shows nobody a disc that is face down or in another hand", () => {
    const s = placed(table(), "skull", "flower", "flower")
    const view = GAME.view(s, "p1")
    expect(view.players[0]!.stack).toEqual([{ id: s.players[0]!.stack[0], type: null }])
    expect(GAME.view(s, "p0").me!.stack[0]!.type).toBe("skull")
    expect(GAME.view(s, null).me).toBeNull()
  })

  /** All that the others and a spectator receive after a move: their view and the log, with the ids of the discs, which are drawn at random, taken out */
  const seen = (step: ReturnType<typeof send>, ids: number[]) =>
    ["p1", "p2", null].map((id) => JSON.stringify([GAME.view(step.state, id), viewLog(step.events, id)], (_, value) => (ids.includes(value) ? "id" : value)))

  it("tells the others the same thing whichever disc is laid", () => {
    const s = placed(table(), "flower", "flower", "flower")
    const { hand } = s.players[0]!
    const told = hand.map((disc) => seen(send(s, "p0", { type: "place", disc }), hand))
    expect(new Set(hand.map((id) => typeOf(s, id)))).toEqual(new Set(["flower", "skull"]))
    for (const each of told) expect(each).toEqual(told[0])
  })

  it("tells the others the same thing whichever disc is discarded, its id included, until the next round is dealt", () => {
    const s = flip(challenged(placed(table(), "skull", "flower", "flower"), 1), "p0", "p0")
    const steps = discsOf(s.players[0]!).map((disc) => send(s, "p0", { type: "discard", disc }))
    for (const step of steps) expect(seen(step, [])).toEqual(seen(steps[0]!, []))
    const dealt = steps.map(({ state }) => ["p1", "p2", null].map((id) => ({ ...GAME.view(next(state), id), me: null })))
    for (const each of dealt) expect(each).toEqual(dealt[0])
  })

  it("draws what an absent player does, so that the id of their disc says nothing of it", () => {
    const laid = { flower: new Set<number>(), skull: new Set<number>() }
    for (let seed = 1; seed <= 200; seed++) {
      const s = playFor(GAME, table(3, seed), "p0")
      const disc = s.players[0]!.stack[0]!
      laid[typeOf(s, disc)].add(disc % 4)
    }
    expect([laid.flower.size, laid.skull.size]).toEqual([4, 4])
  })

  it("gives every disc a new id each round", () => {
    const s = flip(challenged(placed(table(), "flower", "flower", "skull"), 1), "p0", "p0")
    const before = s.players.flatMap(discsOf)
    expect(next(s).players.flatMap(discsOf).some((id) => before.includes(id))).toBe(false)
  })
})

describe("whole games", () => {
  it("end at every table size, by the challenges or by the last one in the game", () => {
    const endings = { challenges: 0, last: 0 }
    for (let n = 3; n <= 6; n++) {
      for (let seed = 1; seed <= 40; seed++) {
        let s = table(n, seed)
        let steps = 0
        while (!GAME.isOver(s) && steps++ < 2000) s = playFor(GAME, s, waitingPlayers(GAME, s)[0]!)
        expect(GAME.isOver(s)).toBe(true)
        const { winners, players } = GAME.view(s, null).results!
        expect([winners.length, players[0]!.playerId, players[1]!.rank]).toEqual([1, winners[0], 2])
        endings[players[0]!.total === GOAL ? "challenges" : "last"] += 1
      }
    }
    expect(endings.challenges).toBeGreaterThan(0)
    expect(endings.last + endings.challenges).toBe(160)
  })
})
