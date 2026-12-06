import { isDeepStrictEqual } from "node:util"
import { isEngineError, waitingPlayers } from "@pbgo/engine-kit"
import { deepFreeze, simulate } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { CATALOGUE } from "./catalogue"
import { GAME } from "./game"
import { newState, problems, randomAction, seedOf, viewOf } from "./test-utils"
import { type Action, CLIENT_ACTIONS, ODIN_ERROR_CODES, type OdinEvent, type State } from "./types"

/**
 * Whole games, played at random and checked after every move.
 *
 * Tables of 2 to 6 players play to the end, half of the games with players away a third of the time, so that the takeover plays for them. After each move this
 * file checks what must hold whatever the cards are: that no card is lost, that the turn goes to the right player, and that the move did what the rulebook says
 * (p. 1). The rules are written again here from the names of the cards (`card-red-3` is the red 3), as a small model that is not the engine's: what may be played,
 * what a set is worth, the card taken back, the passes and the end of a round, the points of a deal and the end of the game. A stored copy of the state replays
 * the move, no view shows a hidden card, and junk actions are refused with a code of the game's list.
 */

const found = new Map<string, { count: number; examples: string[] }>()
function flag(name: string, detail: string): void {
  const bucket = found.get(name) ?? { count: 0, examples: [] }
  bucket.count++
  if (bucket.examples.length < 3) bucket.examples.push(detail)
  found.set(name, bucket)
}
const report = (): string[] => [...found].map(([name, { count, examples }]) => `${name} ×${count}: ${examples.join(" | ")}`)

// --- The rulebook, written again from the names of the cards

/** The colours in the order of the box: the order of their first card in the catalogue. */
const COLOR_ORDER = [...new Set(CATALOGUE.map((key) => key.split("-")[1]!))]
const numberOf = (key: string) => Number(key.split("-")[2])
const colorOf = (key: string) => key.split("-")[1]!
const nameOf = (state: State, id: number): string => CATALOGUE[state.ids.indexOf(id)]!
const namesOf = (state: State, ids: readonly number[]) => ids.map((id) => nameOf(state, id))

/** What a set is worth: its numbers as digits, the highest first; nothing is worth 0. */
const worth = (names: readonly string[]) => (names.length === 0 ? 0 : Number(names.map(numberOf).sort((a, b) => b - a).join("")))
/** One card, or several of one number or of one colour. */
const isSet = (names: readonly string[]) => names.length === 1 || new Set(names.map(numberOf)).size === 1 || new Set(names.map(colorOf)).size === 1
/** Whether `cards` may be played from `hand` on `middle`: a lead is one card or the whole hand that is a set; on a set, as many or one more, a set, worth more. */
function allowed(hand: readonly string[], cards: readonly string[], middle: readonly string[]): boolean {
  if (middle.length === 0) return cards.length === 1 || (cards.length === hand.length && isSet(hand))
  return (cards.length === middle.length || cards.length === middle.length + 1) && isSet(cards) && worth(cards) > worth(middle)
}
/** Whether any play is allowed: every choice of cards of the hand is tried. */
function anyPlay(hand: readonly string[], middle: readonly string[]): boolean {
  for (let mask = 1; mask < 2 ** hand.length; mask++) if (allowed(hand, hand.filter((_, i) => mask & (1 << i)), middle)) return true
  return false
}
/** The cards in the order their value reads: the highest number first, the colours in the order of the box. */
const reading = (names: readonly string[]) => [...names].sort((a, b) => numberOf(b) - numberOf(a) || COLOR_ORDER.indexOf(colorOf(a)) - COLOR_ORDER.indexOf(colorOf(b)))
const totalsOf = (state: State) => state.seats.map((_, seat) => state.scores.reduce((sum, deal) => sum + deal[seat]!, 0))
const without = (list: readonly number[], gone: readonly number[]) => list.filter((id) => !gone.includes(id))
const sorted = (ids: readonly number[]) => [...ids].sort((a, b) => a - b)

const tally = {
  games: 0,
  moves: 0,
  playedFor: 0,
  deals: 0,
  leads: 0,
  wholeHands: 0,
  lastCards: 0,
  plays: [0, 0, 0, 0],
  picksAmongSeveral: 0,
  emptied: 0,
  passes: 0,
  cleared: 0,
  overs: 0,
  ties: 0,
  junk: 0,
  sizes: new Set<number>(),
}

type Move = { at: string; before: State; action: Action | null; after: State; events: OdinEvent[] }

function checkMove({ at, before, action, after, events }: Move): void {
  const ok = (name: string, condition: boolean, more?: () => string) => {
    if (!condition) flag(name, `${at} ${action === null ? "(played for)" : JSON.stringify(action)}${more ? ` — ${more()}` : ""}`)
  }
  const n = before.seats.length
  const kinds = events.map((event) => event.kind)
  tally.moves++

  for (const problem of problems(after)) flag(`state · ${problem}`, at)
  // a move that deals a new deal gives every card a new id (`startDeal`): the same cards, under the ids of the catalogue's order
  const redealt = kinds.includes("deal")
  ok("the ids changed without a deal", redealt || isDeepStrictEqual(before.ids, after.ids))
  ok("a deal kept an id", !redealt || after.ids.every((id) => !before.ids.includes(id)))
  ok("the seats changed", isDeepStrictEqual(before.seats, after.seats))
  const inPlay = (state: State) => sorted([...state.hands.flat(), ...state.middle, ...state.discard, ...state.aside].map((id) => state.ids.indexOf(id)))
  ok("the cards in play changed", isDeepStrictEqual(inPlay(before), inPlay(after)))
  if (GAME.isOver(before)) flag("a move was played in a game that was over", at)

  // who the game waits for: the player of the turn, nobody once it is over
  const over = totalsOf(after).some((total) => total >= 15)
  ok("the game is over and no total reached 15, or the other way round", GAME.isOver(after) === over)
  ok("waitingPlayers is not the player of the turn", isDeepStrictEqual(waitingPlayers(GAME, after), over ? [] : [after.seats[after.turn]]))

  const mover = before.turn
  const hand = before.hands[mover]!
  const middle = namesOf(before, before.middle)
  const view = viewOf(before, before.seats[mover]!)
  ok("canPlay does not say whether a play is allowed", view.me?.canPlay === anyPlay(namesOf(before, hand), middle), () => `${namesOf(before, hand).join(" ")} on ${middle.join(" ")}`)
  ok("wholeHand does not say whether the whole hand may be led", view.me?.wholeHand === (middle.length === 0 && hand.length > 1 && isSet(namesOf(before, hand))))

  if (kinds[0] === "pass") {
    // a pass: nothing is played, the turn goes on, and the round ends when all but one passed in a row (p. 1)
    tally.passes++
    ok("the first player of a round passed", before.middle.length > 0)
    ok("a pass changed a hand", isDeepStrictEqual(before.hands, after.hands))
    if (before.passes + 1 === n - 1) {
      tally.cleared++
      const placer = (before.turn - before.passes - 1 + n) % n
      ok("the round did not end on the last pass", isDeepStrictEqual(kinds, ["pass", "cleared"]))
      ok("the set in the middle was not discarded", after.middle.length === 0 && isDeepStrictEqual(after.discard, [...before.discard, ...before.middle]))
      ok("the next round is not started by the player who placed the set", after.turn === placer && after.passes === 0)
    } else {
      ok("a pass that does not end the round says more", isDeepStrictEqual(kinds, ["pass"]))
      ok("a pass did not pass the turn to the left", after.turn === (mover + 1) % n && after.passes === before.passes + 1)
      ok("a pass moved the middle", isDeepStrictEqual(before.middle, after.middle))
    }
    return
  }

  // a play: what it was, read from the log, checked against the rules written again
  const first = events[0]!
  if (first.kind !== "lead" && first.kind !== "play") return flag("a move was neither a deal, a pass nor a play", `${at} ${kinds.join(" ")}`)
  const played = first.cards.map((face) => face.id)
  const names = namesOf(before, played)
  ok("the log names a card by a key that is not its own", first.cards.every((face) => face.type === nameOf(before, face.id)))
  ok("a card was played that the player did not hold", played.every((id) => hand.includes(id)))
  ok("a play was accepted that the rules refuse", allowed(namesOf(before, hand), names, middle), () => `${names.join(" ")} on ${middle.join(" ")}`)
  ok("the value of the set is not the rulebook's", first.value === worth(names))
  const emptied = played.length === hand.length
  // a play that empties the hand deals the next deal in the same move, unless it ends the game: the middle is then the new deal's, empty
  const dealt = emptied && kinds.includes("deal")
  if (!dealt) ok("the set does not lie in the middle highest number first", isDeepStrictEqual(namesOf(after, after.middle), reading(names)))
  tally.plays[Math.min(played.length, 4) - 1]!++

  if (first.kind === "lead") {
    tally.leads++
    ok("a lead was made on a set", before.middle.length === 0)
    if (played.length > 1) tally.wholeHands++
    else if (emptied) tally.lastCards++
  } else {
    ok("a play was made in the empty middle", before.middle.length > 0)
    ok("the log does not say the value beaten", first.over === worth(middle))
    if (!emptied) {
      // the card taken back: one of the set played on (p. 1), named by its key
      const picked = before.middle.find((id) => nameOf(before, id) === first.picked)
      ok("the card taken back is not one of the set in the middle", picked !== undefined)
      if (before.middle.length > 1) tally.picksAmongSeveral++
      if (action !== null && action.type === "play" && action.pick !== undefined) ok("the card taken back is not the one named", action.pick === picked)
      ok("the hand is not the cards kept and the card taken back", isDeepStrictEqual(after.hands[mover], [...without(hand, played), picked]))
      ok("the rest of the set is not discarded", isDeepStrictEqual(after.discard, [...before.discard, ...without(before.middle, picked === undefined ? [] : [picked])]))
    } else {
      ok("a card was taken back by a play that emptied the hand", first.picked === null)
    }
  }

  if (!emptied) {
    ok("a play ended the deal while the hand held cards", !kinds.includes("end"))
    ok("a play did not pass the turn to the left", after.turn === (mover + 1) % n && after.passes === 0)
    if (first.kind === "lead") ok("a lead changed the hand otherwise", isDeepStrictEqual(after.hands[mover], without(hand, played)))
    return
  }

  // the deal is over (p. 1): a point for each card left in a hand, none for the player who emptied theirs
  tally.emptied++
  const points = before.hands.map((cards, seat) => (seat === mover ? 0 : cards.length))
  ok("the deal did not end at once", kinds[1] === "end")
  ok("the points of the deal are not the cards left in each hand", isDeepStrictEqual(after.scores, [...before.scores, points]), () => JSON.stringify(after.scores.at(-1)))
  ok("the next deal is not dealt by the left of the starter", after.turn === (before.starter + 1) % n)
  const totals = totalsOf(after)
  if (totals.some((total) => total >= 15)) {
    // the end of the game: the fewest points win, a tie shares the win, places shared on equal points (p. 1, the reading validated for places)
    tally.overs++
    const fewest = Math.min(...totals)
    const winners = after.seats.filter((_, seat) => totals[seat] === fewest)
    if (winners.length > 1) tally.ties++
    ok("the game over does not say its winners", kinds.at(-1) === "over" && isDeepStrictEqual((events.at(-1) as { winners?: string[] }).winners, winners))
    const results = GAME.view(after, null).results
    ok("the winners are not the fewest points", isDeepStrictEqual(results?.winners, winners))
    for (const row of results?.players ?? []) {
      const seat = after.seats.indexOf(row.playerId)
      ok("a rank is not one more than the players with fewer points", row.rank === 1 + totals.filter((total) => total < totals[seat]!).length)
      ok("a total is not the sum of the deals", row.total === totals[seat])
    }
  } else {
    ok("the game ended under 15 points", !kinds.includes("over"))
    // the next deal, in the same move: every card in play gathered, nine each, the rest set aside, the left of the last starter starts it (p. 1)
    tally.deals++
    ok("a deal that ends does not deal the next one at once", isDeepStrictEqual(kinds, [first.kind, "end", "deal"]))
    ok("the deal is not nine cards each", after.hands.every((cards) => cards.length === 9))
    ok("the deal does not set the rest aside", after.aside.length === (n === 2 ? 36 : 54) - 9 * n)
    ok("the deal leaves cards in the middle or the discard", after.middle.length === 0 && after.discard.length === 0 && after.passes === 0)
    ok("the deal is not started by the left of the last starter", after.starter === (before.starter + 1) % n && after.turn === after.starter)
  }
}

/** Actions a client could send that are not moves, or not this player's: each must be refused with a code of the game's list, the state untouched. */
function checkJunk(state: State, at: string): void {
  const [mover] = waitingPlayers(GAME, state)
  if (mover === undefined) return
  const seat = state.turn
  const other = state.seats.find((_, i) => i !== seat)!
  const hand = state.hands[seat] ?? []
  const foreign = state.aside[0] ?? state.discard[0] ?? -1
  const junk: unknown[] = [
    { type: "play", playerId: mover },
    { type: "play", playerId: mover, cards: "all" },
    { type: "play", playerId: mover, cards: [] },
    { type: "play", playerId: mover, cards: [hand[0], hand[0]] },
    { type: "play", playerId: mover, cards: [foreign] },
    { type: "play", playerId: mover, cards: hand.slice(0, 1), pick: "first" },
    { type: "play", playerId: mover, cards: hand.slice(0, 1), pick: foreign },
    { type: "play", playerId: mover, cards: hand.slice(0, 1), pick: hand[0] },
    { type: "play", playerId: mover, cards: [...hand, foreign] },
    { type: "play", playerId: other, cards: (state.hands[state.seats.indexOf(other)] ?? []).slice(0, 1) },
    { type: "pass", playerId: other },
    { type: "deal", playerId: mover },
    { type: "shuffle", playerId: mover },
    { type: "pass", playerId: "stranger" },
  ]
  const frozen = deepFreeze(state)
  for (const action of junk) {
    try {
      step(frozen, action as Action)
    } catch (error) {
      tally.junk++
      if (!isEngineError(error)) flag("junk throws a plain error", `${at} ${JSON.stringify(action)}: ${String(error)}`)
      else if (!(ODIN_ERROR_CODES as readonly string[]).includes(error.code)) flag("junk is refused with a code that is not in the list", `${at} ${error.code}`)
    }
  }
}

function playGame(n: number, seed: number, absent: boolean): void {
  tally.games++
  tally.sizes.add(n)
  const label = `${n} players, seed ${seed}`
  // the driver is the kit's (`simulate`): it plays for the players who are away, replays each move on a stored copy and says what is wrong whatever the game; this file checks Odin's rules after every move
  const run = simulate<State, Action, OdinEvent>(GAME, {
    state: newState(n, seedOf(seed)),
    seed,
    label,
    away: absent ? 1 / 3 : 0,
    randomAction,
    onMove: (move) => {
      if (move.index % 37 === 0) checkJunk(move.before, move.at)
      if (move.how === "playedFor") tally.playedFor++
      checkMove({ at: move.at, before: move.before, action: move.action, after: move.after, events: move.events })
    },
  })
  for (const problem of run.problems) flag(problem.replace(/^.*?: /, ""), label)
}

describe("whole games at random, checked after every move against the rules written again", () => {
  it("play to the end at every table size, with and without absent players, and break no rule", () => {
    for (let n = 2; n <= 6; n++) for (let i = 0; i < 6; i++) playGame(n, 100 * n + i, i % 2 === 1)
    expect(report()).toEqual([])
    expect([...tally.sizes].sort()).toEqual([2, 3, 4, 5, 6])
    expect(tally.games).toBe(30)
  }, 120_000)

  it("met every case the rules have: leads of one card, of the whole hand and of the last card; sets of one to four cards and more; a card taken among several; passes, rounds cleared, deals ended and won games", () => {
    expect(tally.leads).toBeGreaterThan(100)
    expect(tally.wholeHands).toBeGreaterThan(0)
    expect(tally.lastCards).toBeGreaterThan(0)
    for (const [i, count] of tally.plays.entries()) expect(count, `plays of ${i + 1} card(s)${i === 3 ? " or more" : ""}`).toBeGreaterThan(0)
    expect(tally.picksAmongSeveral).toBeGreaterThan(0)
    expect(tally.passes).toBeGreaterThan(100)
    expect(tally.cleared).toBeGreaterThan(50)
    expect(tally.emptied).toBe(tally.deals + tally.games)
    expect(tally.overs).toBe(tally.games)
    expect(tally.playedFor).toBeGreaterThan(100)
    expect(tally.junk).toBeGreaterThan(100)
  })

  it("refuses with the game's own codes only what the game lists", () => {
    expect(CLIENT_ACTIONS).toEqual(["play", "pass"])
    for (const code of ["LEAD_ONE_CARD", "CANNOT_PASS", "WRONG_COUNT", "NOT_A_SET", "TOO_LOW"]) expect(ODIN_ERROR_CODES).toContain(code)
  })

  it("plays to the end on the server's clock too: every deal that ends rests, and the clock deals the next one", () => {
    for (let n = 2; n <= 6; n++) {
      let rests = 0
      const run = simulate<State, Action, OdinEvent>(GAME, {
        state: newState(n, seedOf(40 + n)),
        seed: 40 + n,
        label: `${n} players on the clock`,
        away: 1 / 4,
        clock: { start: 1_700_000_000_000, perMove: 1500 },
        randomAction,
        onMove: (move) => {
          for (const problem of problems(move.after)) flag(`state · ${problem}`, move.at)
          // while a deal rests nobody is waited for, and only the clock ends the rest
          if (move.after.break !== undefined) expect(waitingPlayers(GAME, move.after)).toEqual([])
          if (move.how === "deadline") rests++
        },
      })
      expect(run.problems).toEqual([])
      expect(run.over).toBe(true)
      expect(rests).toBe(run.deadlines)
      expect(run.deadlines).toBe(run.state.scores.length - 1)
    }
    expect(report()).toEqual([])
  })
})
