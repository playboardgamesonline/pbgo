import { deadlineOf, OPENING_DEAL_SECONDS, ROUND_DEAL_SECONDS, stepOf, systemAction } from "@pbgo/engine-kit"
import { deepFreeze } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { GAME } from "./game"
import { totalsOf } from "./machine"
import { act, betAll, cardIn, handNames, layout, playKey, refusal, said, viewOf, waiting } from "./test-utils"
import type { State } from "./types"

// What each Mission card does (rules spec, Standard missions and Expert missions; pp. 14–19), with the readings of the spec's open points.

/** Plays every card left, each player their first playable card in turn, and gives the state once the round is scored. */
function playOut(state: State): State {
  let s = state
  for (let guard = 0; s.stage !== "scored" && guard < 200; guard++) {
    const [who] = waiting(s)
    const seat = s.seats.indexOf(who!)
    const card = s.hands[seat]![0]!
    s = act(s, { type: "play", playerId: who!, card, ...(handNames(s, who!)[0] === "joker" ? { value: 0 } : {}) })
  }
  return s
}

describe("passing cards (p. 14)", () => {
  const start = () =>
    betAll(
      layout({
        mission: "pass-2-ccw-4",
        hands: [
          ["n-1", "n-2", "n-3", "n-4"],
          ["n-11", "n-12", "n-13", "n-14"],
          ["n-21", "n-22", "n-23", "n-24"],
        ],
      }),
      [1, 1, 1],
    )

  it("waits for every player to choose their cards once the bets are in", () => {
    const s = start()
    expect(s.stage).toBe("pass")
    expect(waiting(s)).toEqual(["ann", "bob", "cid"])
    expect(viewOf(s, "bob").phase).toEqual({ kind: "pass", count: 2, direction: "ccw" })
  })

  it("takes as many different cards of the hand as the mission says", () => {
    const s = start()
    const [one, two] = [cardIn(s, "ann", "n-1"), cardIn(s, "ann", "n-2")]
    expect(refusal(() => act(s, { type: "pass", playerId: "ann", cards: [one] }))).toBe("INVALID_CHOICE")
    expect(refusal(() => act(s, { type: "pass", playerId: "ann", cards: [one, one] }))).toBe("INVALID_CHOICE")
    expect(refusal(() => act(s, { type: "pass", playerId: "ann", cards: [one, cardIn(s, "bob", "n-11")] }))).toBe("INVALID_CHOICE")
    const chose = act(s, { type: "pass", playerId: "ann", cards: [one, two] })
    expect(waiting(chose)).toEqual(["bob", "cid"])
    expect(viewOf(chose, "ann").me!.passing).toEqual([one, two])
    expect(viewOf(chose, "bob").players[0]!.ready).toBe(true)
    expect(JSON.stringify(viewOf(chose, "bob"))).not.toContain(JSON.stringify(one))
  })

  it("passes them all at once to the next player counter-clockwise, the seat before, once everybody has chosen (reading \"The direction of the arrows\")", () => {
    let s = start()
    s = act(s, { type: "pass", playerId: "ann", cards: [cardIn(s, "ann", "n-1"), cardIn(s, "ann", "n-2")] })
    s = act(s, { type: "pass", playerId: "bob", cards: [cardIn(s, "bob", "n-11"), cardIn(s, "bob", "n-12")] })
    const last = said(s, { type: "pass", playerId: "cid", cards: [cardIn(s, "cid", "n-21"), cardIn(s, "cid", "n-22")] })
    s = last.state
    expect(handNames(s, "ann")).toEqual(["n-3", "n-4", "n-11", "n-12"])
    expect(handNames(s, "bob")).toEqual(["n-13", "n-14", "n-21", "n-22"])
    expect(handNames(s, "cid")).toEqual(["n-1", "n-2", "n-23", "n-24"])
    expect(s.stage).toBe("play")
    expect(waiting(s)).toEqual(["ann"])
    // only the two players read which cards were passed
    const passed = last.events.find((entry) => entry.event.kind === "passed" && entry.event.by === "ann")!
    expect(passed.to).toEqual(["ann", "cid"])
    expect(passed.masked).toEqual({ kind: "passed", by: "ann", to: "cid", count: 2 })
  })

  it("passes the whole hand clockwise, the next seat, with no choice to make (p. 14)", () => {
    const s = betAll(layout({ mission: "pass-hand-cw-5", hands: [["n-1"], ["n-2"], ["n-3"]] }), [0, 0, 0])
    expect(s.stage).toBe("play")
    expect([handNames(s, "ann"), handNames(s, "bob"), handNames(s, "cid")]).toEqual([["n-3"], ["n-1"], ["n-2"]])
  })
})

describe("One more card (p. 15)", () => {
  it("gives each player a card from the cards set aside once the bets are in, and three tricks are played", () => {
    const start = layout({ mission: "one-more-2", hands: [["n-1", "n-2"], ["n-3", "n-4"]] })
    const step = said(start, { type: "bet", playerId: "ann", amount: 0 })
    const done = said(step.state, { type: "bet", playerId: "bob", amount: 0 })
    expect(done.state.hands.map((hand) => hand.length)).toEqual([3, 3])
    expect(done.state.deck).toHaveLength(start.deck.length - 2)
    const drawn = done.events.filter((entry) => entry.event.kind === "drawn")
    expect(drawn.map((entry) => entry.to)).toEqual([["ann"], ["bob"]])
    expect(drawn.map((entry) => entry.masked)).toEqual([
      { kind: "drawn", by: "ann" },
      { kind: "drawn", by: "bob" },
    ])
    expect(playOut(done.state).sheet[0]!.tricks.reduce((a, b) => a + b)).toBe(3)
  })
})

describe("Partner (p. 18)", () => {
  const start = () =>
    betAll(
      layout({
        mission: "partner-3",
        hands: [["n-50"], ["n-20"], ["n-10"]],
      }),
      [0, 0, 0],
    )

  it("has every player pick another player, shown once all have", () => {
    let s = start()
    expect(s.stage).toBe("partner")
    expect(refusal(() => act(s, { type: "partner", playerId: "ann", target: "ann" }))).toBe("INVALID_TARGET")
    expect(refusal(() => act(s, { type: "partner", playerId: "ann", target: "zed" }))).toBe("INVALID_TARGET")
    s = act(s, { type: "partner", playerId: "ann", target: "cid" })
    expect(viewOf(s, "bob").players[0]!.partner).toBeNull()
    expect(viewOf(s, "ann").me!.partner).toBe("cid")
    s = act(act(s, { type: "partner", playerId: "bob", target: "cid" }), { type: "partner", playerId: "cid", target: "bob" })
    expect(s.stage).toBe("play")
    expect(viewOf(s, "bob").players.map((p) => p.partner)).toEqual(["cid", "cid", "bob"])
  })

  it("adds the Pilis of the player picked to one's own, a player picked by several giving them to each", () => {
    let s = start()
    s = act(act(act(s, { type: "partner", playerId: "ann", target: "cid" }), { type: "partner", playerId: "bob", target: "cid" }), { type: "partner", playerId: "cid", target: "bob" })
    // ann wins the trick with 50 and bet 0: 1 Pili; bob and cid bet 0 and won none: none of their own
    s = playOut(s)
    expect(s.sheet[0]!.pilis).toEqual([1, 0, 0])
    const t = act(act(act(start(), { type: "partner", playerId: "ann", target: "bob" }), { type: "partner", playerId: "bob", target: "ann" }), { type: "partner", playerId: "cid", target: "ann" })
    expect(playOut(t).sheet[0]!.pilis).toEqual([1, 1, 1])
  })
})

describe("Swap (p. 19)", () => {
  const start = () =>
    betAll(
      layout({
        mission: "swap-5",
        hands: [
          ["n-50", "n-1"],
          ["n-20", "n-2"],
          ["n-10", "joker"],
        ],
      }),
      [1, 0, 0],
    )

  it("has the winner of a trick pick a player, then both choose the card they give, unseen (reading \"Swap and the trick order\")", () => {
    let s = playKey(playKey(playKey(start(), "ann", "n-50"), "bob", "n-20"), "cid", "n-10")
    expect(s.stage).toBe("pick")
    expect(waiting(s)).toEqual(["ann"])
    expect(refusal(() => act(s, { type: "swap", playerId: "bob", target: "cid" }))).toBe("NOT_YOUR_TURN")
    expect(refusal(() => act(s, { type: "swap", playerId: "ann", target: "ann" }))).toBe("INVALID_TARGET")
    s = act(s, { type: "swap", playerId: "ann", target: "cid" })
    expect(s.stage).toBe("give")
    expect(waiting(s)).toEqual(["ann", "cid"])
    expect(viewOf(s, "bob").phase).toEqual({ kind: "give", players: ["ann", "cid"] })
    expect(refusal(() => act(s, { type: "give", playerId: "bob", card: cardIn(s, "bob", "n-2") }))).toBe("NOT_YOUR_TURN")
    s = act(s, { type: "give", playerId: "cid", card: cardIn(s, "cid", "joker") })
    expect(JSON.stringify(viewOf(s, "ann"))).not.toContain(`"type":"joker"`)
    const swapped = said(s, { type: "give", playerId: "ann", card: cardIn(s, "ann", "n-1") })
    s = swapped.state
    expect(handNames(s, "ann")).toEqual(["joker"])
    expect(handNames(s, "cid")).toEqual(["n-1"])
    expect(s.stage).toBe("play")
    expect(waiting(s)).toEqual(["ann"])
    const entry = swapped.events.find((e) => e.event.kind === "swapped")!
    expect(entry.to).toEqual(["ann", "cid"])
    expect(entry.masked).toEqual({ kind: "swapped", players: ["ann", "cid"] })
  })

  it("has no swap after the last trick (reading \"Swap after the last trick\")", () => {
    const s = layout({ mission: "swap-5", hands: [["n-50"], ["n-20"], ["n-10"]], bets: [1, 0, 1] })
    expect(playOut(s).stage).toBe("scored")
  })
})

describe("Together (p. 16)", () => {
  const start = () => betAll(layout({ mission: "together-4", hands: [["n-50", "n-1"], ["n-20", "joker"], ["n-10", "n-30"]] }), [1, 1, 1])

  it("has every player choose their card at once, unseen until the last has, and may choose again", () => {
    let s = start()
    expect(waiting(s)).toEqual(["ann", "bob", "cid"])
    expect(viewOf(s, "ann").phase).toEqual({ kind: "play", player: null })
    s = playKey(s, "bob", "n-20")
    s = playKey(s, "bob", "joker", 56)
    expect(viewOf(s, "bob").me!.chosen).toEqual({ card: cardIn(s, "bob", "joker"), value: 56 })
    expect(JSON.stringify(viewOf(s, "ann"))).not.toContain(String(cardIn(s, "bob", "joker")))
    expect(viewOf(s, "ann").players[1]!.ready).toBe(true)
    s = playKey(playKey(s, "cid", "n-10"), "ann", "n-50")
    expect(s.taken).toHaveLength(1)
    // the cards are turned over in the order of the table from the leader, the dealer
    expect(viewOf(s, null).lastTrick).toMatchObject({ winner: "bob", plays: [{ playerId: "ann" }, { playerId: "bob", value: 56 }, { playerId: "cid" }] })
    expect(waiting(s)).toEqual(["ann", "bob", "cid"])
  })

  it("refuses a card that is not in the hand", () => {
    const s = start()
    expect(refusal(() => act(s, { type: "play", playerId: "ann", card: cardIn(s, "bob", "n-20") }))).toBe("UNKNOWN_CARD")
  })
})

describe("the missions of the score", () => {
  it("costs one Pili for each trick between the bet and the tricks won: a bet of 1 with 3 tricks costs 2 (p. 5)", () => {
    const s = layout({ hands: [["n-50", "n-51", "n-52"], ["n-1", "n-2", "n-3"]], bets: [1, 1] })
    expect(playOut(s).sheet[0]!.pilis).toEqual([2, 1])
  })

  it("Hot numbers: one Pili for each trick won that holds a hot number, one for the trick whatever it holds; not the Joker's value (p. 19, readings)", () => {
    // ann wins both tricks: the first holds 33 and 34, the second the Joker given 35
    const s = layout({ mission: "hot-33-38", hands: [["n-50", "n-51"], ["n-33", "n-34"], ["joker", "n-1"]], bets: [2, 0, 1] })
    let t = playKey(playKey(playKey(s, "ann", "n-50"), "bob", "n-33"), "cid", "n-1")
    t = playKey(playKey(playKey(t, "ann", "n-51"), "bob", "n-34"), "cid", "joker", 35)
    expect(t.sheet[0]!.pilis).toEqual([2, 0, 1])
  })

  it("First and last: the winners of the first and the last trick take one Pili each (p. 17)", () => {
    const s = layout({ mission: "first-last-4", hands: [["n-50", "n-51", "n-1"], ["n-2", "n-3", "n-52"]], bets: [2, 0] })
    // each plays their lowest card: bob wins the first trick (2 over 1) and the last (52 over 51), ann the second: ann 1 missed, bob 2 missed and the two tricks
    expect(playOut(s).sheet[0]!.pilis).toEqual([1, 4])
  })

  it("Bet kept, Pilis back: a bet won exactly gives back as many Pilis as the bet, never under 0 (p. 16, reading \"Pilis given back\")", () => {
    const s = layout({
      mission: "bet-kept-3",
      hands: [["n-50", "n-51", "n-52"], ["n-1", "n-2", "n-3"]],
      bets: [3, 1],
      sheet: [{ mission: null, bets: [0, 0], tricks: [1, 4], pilis: [1, 4] }],
    })
    const t = playOut(s)
    // ann won her 3: 3 back from 1, down to 0 and no further; bob bet 1 and won none
    expect(t.sheet[1]!.pilis).toEqual([-1, 1])
    expect(totalsOf(t)).toEqual([1 - 1, 5])
  })
})

describe("the end (p. 5)", () => {
  it("comes after the round in which a player reaches 6 Pilis: the fewest win, shared on a tie (reading \"A tie for the fewest Pilis\")", () => {
    const s = layout({ hands: [["n-50"], ["n-1"], ["n-2"]], bets: [0, 0, 0], sheet: [{ mission: null, bets: [0, 0, 0], tricks: [5, 0, 0], pilis: [5, 0, 0] }] })
    const end = playOut(s)
    expect(GAME.isOver(end)).toBe(true)
    expect(viewOf(end, null).phase).toEqual({ kind: "over" })
    expect(viewOf(end, null).results).toMatchObject({ winners: ["bob", "cid"], players: [{ playerId: "bob", rank: 1 }, { playerId: "cid", rank: 1 }, { playerId: "ann", rank: 3, total: 6 }] })
    expect(refusal(() => act(end, { type: "deal", playerId: "bob" }))).toBe("GAME_OVER")
  })

  it("does not come while every player has fewer than 6", () => {
    const end = playOut(layout({ hands: [["n-50"], ["n-1"]], bets: [0, 0], sheet: [{ mission: null, bets: [0, 0], tricks: [4, 0], pilis: [4, 0] }] }))
    expect(GAME.isOver(end)).toBe(false)
    expect(viewOf(end, null).phase).toEqual({ kind: "between", dealer: "bob", clock: false })
    expect(waiting(end)).toEqual(["bob"])
  })
})

describe("the break between two rounds", () => {
  it("starts with the time of the step that ended the round, waits for nobody and deals by the clock", () => {
    const s = layout({ hands: [["n-50"], ["n-1"]], bets: [0, 0] })
    const scored = act(playKey(s, "ann", "n-50"), { type: "play", playerId: "bob", card: cardIn(s, "bob", "n-1"), at: 10_000 } as never)
    expect(scored.break).toBeDefined()
    expect(waiting(scored)).toEqual([])
    const due = deadlineOf(GAME, deepFreeze(scored))!
    expect(due.action.type).toBe("nextRound")
    const next = stepOf(GAME, scored, { ...due.action, at: due.at }).state
    expect(next.round).toBe(2)
    expect(next.dealer).toBe(1)
    expect(waiting(next)).toEqual([next.seats[1]])
  })
})

describe("the look of Three seconds and Blind (pp. 17–18, reading \"The timers online\")", () => {
  const blind = () => layout({ mission: "blind-3", look: true, hands: [["n-1", "n-2", "n-3"], ["n-4", "n-5", "n-6"]] })

  /** The table goes live at `at`, then the clock shows the hands once they are dealt */
  const looking = (state: State, at: number) => {
    const due = deadlineOf(GAME, GAME.begin!(state, at))!
    return stepOf(GAME, GAME.begin!(state, at), { ...due.action, at: due.at }).state
  }

  it("waits for the hands to be dealt on the boards once the table goes live: nobody sees a hand, bets or is waited for", () => {
    const begun = GAME.begin!(blind(), 1_000)
    expect(begun.dealClock).toEqual({ endsAt: 1_000 + OPENING_DEAL_SECONDS * 1000, seconds: OPENING_DEAL_SECONDS })
    expect(GAME.begin!(begun, 2_000)).toEqual(GAME.begin!(blind(), 2_000))
    expect(viewOf(begun, "ann").look).toEqual({ seconds: 5, shown: false })
    expect(viewOf(begun, "ann").me!.hand.every((card) => card.type === null)).toBe(true)
    expect(waiting(begun)).toEqual([])
    expect(refusal(() => act(begun, { type: "bet", playerId: "ann", amount: 1 }))).toBe("INVALID_PHASE")
  })

  it("then shows the hands for the whole look, and the clock hides them", () => {
    const shownAt = 1_000 + OPENING_DEAL_SECONDS * 1000
    expect(deadlineOf(GAME, GAME.begin!(blind(), 1_000))).toEqual({ at: shownAt, action: systemAction("show", shownAt) })
    const shown = looking(blind(), 1_000)
    expect(shown.dealClock).toBeUndefined()
    expect(shown.lookClock).toEqual({ endsAt: shownAt + 5_000, seconds: 5 })
    expect(viewOf(shown, "ann").look).toEqual({ seconds: 5, shown: true })
    expect(viewOf(shown, "ann").me!.hand.every((card) => card.type !== null)).toBe(true)
    const due = deadlineOf(GAME, shown)!
    expect(due).toEqual({ at: shownAt + 5_000, action: systemAction("hide", shownAt + 5_000) })
    const hidden = stepOf(GAME, shown, { ...due.action, at: due.at })
    expect(hidden.state.look).toBe(false)
    expect(hidden.events.map((entry) => entry.event)).toEqual([{ kind: "hidden" }])
    expect(viewOf(hidden.state, "ann").me!.hand.every((card) => card.type === null)).toBe(true)
    expect(deadlineOf(GAME, hidden.state)).toBeNull()
  })

  it("lets the bets be made while it runs, and ends with the last bet", () => {
    const one = act(looking(blind(), 0), { type: "bet", playerId: "ann", amount: 1 })
    expect(one.look).toBe(true)
    const two = act(one, { type: "bet", playerId: "bob", amount: 1 })
    expect(two.look).toBe(false)
    expect(two.lookClock).toBeUndefined()
  })

  it("ends with the first bet when no clock runs", () => {
    expect(act(blind(), { type: "bet", playerId: "ann", amount: 1 }).look).toBe(false)
  })

  it("refuses the clock's actions from a player, and when no look runs", () => {
    expect(refusal(() => act(GAME.begin!(blind(), 0), { type: "show", playerId: "ann" } as never))).toBe("INVALID_ACTION")
    expect(refusal(() => act(blind(), systemAction("show", 0) as never))).toBe("INVALID_PHASE")
    expect(refusal(() => act(blind(), { type: "hide", playerId: "ann" } as never))).toBe("INVALID_ACTION")
    const plain = layout({ hands: [["n-1"], ["n-2"]] })
    expect(refusal(() => act(plain, systemAction("hide", 0) as never))).toBe("INVALID_PHASE")
  })

  it("comes once a next round is dealt, the cards of the round before put away first", () => {
    const scored = layout({ hands: [[], []], bets: [0, 0], stage: "scored", sheet: [{ mission: null, bets: [0, 0], tricks: [1, 0], pilis: [1, 0] }] })
    const next = act({ ...scored, missions: [20] }, { type: "deal", playerId: "bob", at: 50_000 } as never)
    expect(next.mission).toBe(20)
    expect(next.look).toBe(false)
    expect(next.dealClock).toEqual({ endsAt: 50_000 + ROUND_DEAL_SECONDS * 1000, seconds: ROUND_DEAL_SECONDS })
  })
})
