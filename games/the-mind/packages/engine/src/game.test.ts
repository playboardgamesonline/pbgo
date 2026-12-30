import { playFor, waitingPlayers } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { NEXT_LEVEL_SECONDS, type Action, type State, cardNumbered as numbered, valueOf } from "./types"

const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` }))
const table = (n = 3, seed = 1) => GAME.setup({ players: seats(n), options: {}, seed })
const act = (state: State, playerId: string, action: Record<string, unknown>) => GAME.apply(state, { playerId, ...action } as Action)
/** The tables made up here keep the cards of the first level */
const cardNumbered = (value: number) => numbered(value, 1)
const play = (state: State, playerId: string, value: number) => act(state, playerId, { type: "play", card: cardNumbered(value) })
const events = (state: State, action: Record<string, unknown>) => GAME.step!(state, action as Action).events.map(({ event }) => event)
const refused = (code: string) => expect.objectContaining({ code })
const hands = (state: State) => state.players.map(({ hand }) => hand.map(valueOf))

/** A table that plays its cards: the hands, the level, what is left to it */
function at(cards: number[][], rest: Partial<State> = {}): State {
  const s = structuredClone(table(cards.length))
  Object.assign(s, { phase: "playing", level: 1, ...rest })
  s.players.forEach((player, i) => Object.assign(player, { hand: cards[i]!.map((value) => cardNumbered(value)), ready: true }))
  return s
}

describe("the start", () => {
  it("gives a life for each player, one star, one card each, and 12, 10 or 8 levels", () => {
    for (const [n, levels] of [[2, 12], [3, 10], [4, 8]] as const) expect(GAME.view(table(n), "p0")).toMatchObject({ lives: n, stars: 1, level: 1, levels, phase: "focus" })
    expect(hands(table(4)).map((hand) => hand.length)).toEqual([1, 1, 1, 1])
  })

  it("waits for every hand on the table before a card is played", () => {
    let s = table(2)
    expect(() => act(s, "p0", { type: "play", card: s.players[0]!.hand[0] })).toThrow(refused("INVALID_PHASE"))
    s = act(s, "p1", { type: "ready" })
    expect(waitingPlayers(GAME, s)).toEqual(["p0"])
    expect(() => act(s, "p1", { type: "ready" })).toThrow(refused("INVALID_PHASE"))
    s = act(s, "p0", { type: "ready" })
    expect([s.phase, waitingPlayers(GAME, s)]).toEqual(["playing", ["p0", "p1"]])
  })
})

describe("a card", () => {
  const s = at([[10, 40], [20, 50], [30, 60]], { level: 2 })

  it("is played by anybody, always their lowest", () => {
    expect(GAME.view(play(s, "p0", 10), null).pile).toEqual({ top: cardNumbered(10), under: null, count: 1 })
    expect(() => play(s, "p0", 40)).toThrow(refused("NOT_LOWEST"))
    expect(() => play(s, "p0", 20)).toThrow(refused("UNKNOWN_CARD"))
  })

  it("costs one life when others held lower ones, which are all set aside, and the table gathers", () => {
    const after = play(s, "p2", 30)
    expect(after).toMatchObject({ lives: 2, phase: "focus", aside: [10, 20].map((value) => cardNumbered(value)) })
    expect(hands(after)).toEqual([[40], [50], [60]])
    expect(events(s, { type: "play", playerId: "p2", card: cardNumbered(30) })[1]).toMatchObject({ type: "mistake", lives: 2, shown: [{ playerId: "p0", card: cardNumbered(10) }, { playerId: "p1", card: cardNumbered(20) }] })
  })

  it("says nothing of whose is the lowest", () => {
    expect(waitingPlayers(GAME, s)).toEqual(["p0", "p1", "p2"])
    expect(JSON.stringify(GAME.view(s, "p0"))).not.toContain(String(cardNumbered(20)))
  })

  it("loses the game with the last life", () => {
    const lost = play({ ...s, lives: 1 }, "p1", 20)
    expect(GAME.view(lost, "p0")).toMatchObject({ phase: "over", results: { coop: "lost", winners: [] }, sharedScores: [{ score: 1, of: 10 }] })
  })
})

describe("a level", () => {
  it("is cleared when no hand has a card: the next one is dealt, one card more each", () => {
    const next = play(play(at([[10], [20]]), "p0", 10), "p1", 20)
    expect(next).toMatchObject({ level: 2, phase: "focus", pile: [], aside: [], stars: 1, lives: 2 })
    expect(hands(next).map((hand) => hand.length)).toEqual([2, 2])
    for (const hand of hands(next)) expect(hand).toEqual([...hand].sort((a, b) => a - b))
  })

  it("rests before the next one when the server tells the time: the clock deals it", () => {
    const cleared = act(at([[10], []]), "p0", { type: "play", card: cardNumbered(10), at: 1000 })
    expect([cleared.phase, cleared.level, cleared.pile.length, waitingPlayers(GAME, cleared)]).toEqual(["cleared", 1, 1, []])
    expect(GAME.view(cleared, "p0").sharedScores[0]!.score).toBe(1)
    // As long as the board takes to put the card of the next level in its place
    const { at: deals, action } = GAME.nextDeadline!(cleared)!
    expect(deals).toBe(1000 + NEXT_LEVEL_SECONDS.bare * 1000)
    const next = GAME.apply(cleared, action as Action)
    expect([next.phase, next.level, next.pile, GAME.nextDeadline!(next)]).toEqual(["focus", 2, [], null])
  })

  it("gives a star after 2, 5 and 8, a life after 3, 6 and 9, as many as the box has", () => {
    const clear = (level: number, rest = {}) => play(at([[10], []], { level, ...rest }), "p0", 10)
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((level) => [clear(level).stars, clear(level).lives])).toEqual(
      [[1, 2], [2, 2], [1, 3], [1, 2], [2, 2], [1, 3], [1, 2], [2, 2], [1, 3], [1, 2], [1, 2]],
    )
    expect([clear(2, { stars: 3 }).stars, clear(3, { lives: 5 }).lives]).toEqual([3, 5])
  })

  it("wins the game when it is the last", () => {
    const won = play(at([[10], []], { level: 12 }), "p0", 10)
    expect(GAME.view(won, "p1")).toMatchObject({ phase: "over", results: { coop: "won", winners: ["p0", "p1"] }, sharedScores: [{ score: 12, of: 12 }] })
  })
})

describe("a star", () => {
  const s = at([[10, 40], [20, 50], []], { level: 2 })

  const four = at([[10, 40], [20, 50], [30], [60]], { level: 2 })
  const star = (state: typeof s, playerId: string, agree: boolean) => act(state, playerId, { type: "star", agree })

  it("is thrown when more than half of the players who have cards raise their hand: each shows their lowest", () => {
    const asked = star(s, "p0", true)
    // two hold cards: both hands are needed
    expect([asked.stars, waitingPlayers(GAME, asked), GAME.view(asked, "p1").handsNeeded]).toEqual([1, ["p1"], 2])
    const thrown = star(asked, "p1", true)
    expect(thrown).toMatchObject({ stars: 0, lives: 3, phase: "focus", aside: [] })
    // the cards are seen by all and stay in the hands
    expect(GAME.view(thrown, "p2").shown).toEqual([{ playerId: "p0", card: cardNumbered(10) }, { playerId: "p1", card: cardNumbered(20) }])
    expect(hands(thrown)).toEqual([[10, 40], [20, 50], []])
    // four hold cards: three hands are enough, and the one who said no shows a card too
    const three = star(star(star(four, "p0", true), "p3", false), "p1", true)
    expect([three.stars, GAME.view(three, "p1").handsNeeded, waitingPlayers(GAME, three)]).toEqual([1, 3, ["p2"]])
    expect(events(three, { type: "star", playerId: "p2", agree: true })[1]).toMatchObject({ type: "star", voters: ["p0", "p1", "p2"], shown: [{}, {}, {}, { playerId: "p3" }] })
  })

  it("can be taken back, and a card played ends the vote", () => {
    const asked = star(s, "p0", true)
    expect(star(asked, "p0", false).players[0]!.star).toBe(false)
    expect(star(star(star(four, "p0", true), "p1", false), "p0", false).players[1]!.against).toBe(false)
    expect(play(star(s, "p1", true), "p0", 10).players[1]!.star).toBe(false)
  })

  it("is refused once too many said no: every hand goes down", () => {
    const no = (playerId: string) => ({ type: "star", playerId, agree: false })
    expect(() => act(s, "p1", no("p1"))).toThrow(refused("INVALID_PHASE"))
    const asked = star(s, "p0", true)
    expect(events(asked, no("p1"))).toEqual([{ type: "starRefused", playerId: "p1", over: true }])
    expect(star(asked, "p1", false)).toMatchObject({ stars: 1, phase: "playing", players: [{ star: false }, { star: false, against: false }, { star: false }] })
    const one = star(star(four, "p0", true), "p1", false)
    expect(one.players.map((player) => [player.star, player.against])).toEqual([[true, false], [false, true], [false, false], [false, false]])
    expect(() => star(one, "p1", false)).toThrow(refused("INVALID_PHASE"))
    // they may change their mind
    expect(star(one, "p1", true).players[1]).toMatchObject({ star: true, against: false })
    expect(star(one, "p2", false).players.some((player) => player.star || player.against)).toBe(false)
    expect(() => act(asked, "p0", { type: "star" })).toThrow(refused("INVALID_ACTION"))
  })

  it("is one the table has, asked by somebody who has cards", () => {
    expect(() => act({ ...s, stars: 0 }, "p0", { type: "star", agree: true })).toThrow(refused("NO_STAR"))
    expect(() => act(s, "p2", { type: "star", agree: true })).toThrow(refused("INVALID_PHASE"))
  })

  it("shows the cards until the table is ready, then they are played like any other", () => {
    const thrown = star(star(at([[10], [20]]), "p0", true), "p1", true)
    const one = act(thrown, "p0", { type: "ready" })
    expect(GAME.view(one, "p0").shown).toHaveLength(2)
    const ready = act(one, "p1", { type: "ready" })
    expect([ready.phase, GAME.view(ready, "p0").shown]).toEqual(["playing", []])
    expect(play(ready, "p1", 20)).toMatchObject({ lives: 1 })
    expect(play(play(ready, "p0", 10), "p1", 20)).toMatchObject({ level: 2, lives: 2 })
  })
})

describe("the count before the cards", () => {
  it("runs 3 seconds once everybody is ready, then the clock opens the play", () => {
    const one = GAME.apply(table(2), { type: "ready", playerId: "p0", at: 1000 })
    expect([one.phase, GAME.nextDeadline!(one)]).toEqual(["focus", null])
    const counting = GAME.apply(one, { type: "ready", playerId: "p1", at: 2000 })
    expect([counting.phase, waitingPlayers(GAME, counting)]).toEqual(["counting", []])
    expect(() => play(counting, "p0", 1)).toThrow(refused("INVALID_PHASE"))
    const { at, action } = GAME.nextDeadline!(counting)!
    expect(at).toBe(5000)
    const open = GAME.apply(counting, action)
    expect(open).toMatchObject({ phase: "playing", since: 5000 })
    expect([open.count, GAME.nextDeadline!(open)]).toEqual([undefined, null])
    expect(() => GAME.apply(open, action)).toThrow(refused("INVALID_PHASE"))
    expect(() => GAME.apply(counting, { ...action, playerId: "p0" } as never)).toThrow(refused("INVALID_ACTION"))
  })
})

describe("stop", () => {
  it("gathers the table again, by anybody", () => {
    const stopped = act(at([[10], [20], []]), "p2", { type: "stop" })
    expect([stopped.phase, waitingPlayers(GAME, stopped)]).toEqual(["focus", ["p0", "p1", "p2"]])
    expect(() => act(stopped, "p0", { type: "stop" })).toThrow(refused("INVALID_PHASE"))
  })
})

describe("a player who is played for", () => {
  const s = at([[10], [20]], { since: 0 })
  const alone = (state: State, id: string, time: number) => GAME.autoPlayStep!(state, id, time).state

  it("waits for their moment, and never plays over a lower card", () => {
    expect(alone(s, "p0", 100).pile).toEqual([])
    expect(alone(s, "p0", 1200).pile).toEqual([cardNumbered(10)])
    expect(alone(s, "p1", 60_000).pile).toEqual([])
  })

  it("plays at once when they left and it is theirs to play, else has nothing to do", () => {
    expect(alone(alone(s, "p0", 100), "p0", 100).pile).toEqual([cardNumbered(10)])
    expect(() => alone(alone(s, "p1", 100), "p1", 100)).toThrow(refused("INVALID_PHASE"))
  })
})

describe("whole games", () => {
  it("are half as long at a fast table", () => {
    for (const players of [2, 3, 4]) {
      const goal = GAME.goalFor!("short", players)
      const seats = Array.from({ length: players }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` }))
      let s = GAME.setup({ players: seats, options: {}, seed: 7, goal })
      expect(GAME.view(s, null).levels).toBe(goal)
      while (!GAME.isOver(s)) s = GAME.debug!.turn!(s) as State
      expect(s.level).toBe(goal)
    }
  })

  it("end at every table size", () => {
    for (let n = 2; n <= 4; n++) {
      for (let seed = 1; seed <= 30; seed++) {
        let s = table(n, seed)
        while (!GAME.isOver(s)) s = playFor(GAME, s, waitingPlayers(GAME, s)[0]!)
        expect(GAME.view(s, null).results!.coop).toBe("lost")
      }
      let won = table(n, 7)
      while (!GAME.isOver(won)) won = GAME.debug!.turn!(won) as State
      expect(GAME.view(won, null).results!.coop).toBe("won")
    }
  })
})
