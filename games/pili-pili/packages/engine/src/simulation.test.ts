import { createRng, deadlineOf, playFor, stepOf, waitingPlayers } from "@pbgo/engine-kit"
import { deepFreeze } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { step } from "./actions"
import { GAME } from "./game"
import { missionOf, totalsOf, winnerOf } from "./machine"
import { MAX_PLAYERS, MIN_PLAYERS } from "./setup"
import { modelPilis, modelWinner, namedTrick, newState, problems, randomAction, refusal, seedOf } from "./test-utils"
import { type Action, PILI_PILI_ERROR_CODES, type State } from "./types"

// Whole games, played at random by the rules, checked after every move against the invariants of a state (`problems`) and against a small model of the booklet written from the names of the faces
// (`modelWinner`, `modelPilis` of test-utils.ts): who wins each trick, what each round costs. Some players are away now and then, and the takeover plays for them; half the games are told the time, so that
// the looks of Three seconds and Blind and the breaks between rounds run on their clocks.

/** Junk a client could send: every one of them is refused with a code of the game's list, and changes nothing. */
function junk(s: State): unknown[] {
  const [who] = waitingPlayers(GAME, s)
  const someone = who ?? s.seats[0]!
  return [
    null,
    "play",
    {},
    { type: "fly", playerId: someone },
    { type: "bet", playerId: someone, amount: "three" },
    { type: "bet", playerId: someone, amount: -1 },
    { type: "bet", playerId: someone },
    { type: "bet", playerId: "zed", amount: 0 },
    { type: "play", playerId: someone, card: -1 },
    { type: "play", playerId: someone, card: "n-1" },
    { type: "pass", playerId: someone, cards: "all" },
    { type: "partner", playerId: someone, target: someone },
    { type: "swap", playerId: someone, target: 3 },
    { type: "give", playerId: someone, card: -5 },
    { type: "deal", playerId: "zed" },
    { type: "show", playerId: someone },
    { type: "hide", playerId: someone },
    { type: "nextRound", playerId: someone },
  ]
}

/** Checks a move: each trick it took against the model, the round it scored against the model. */
function checkMove(before: State, after: State, seen: Set<string>) {
  const fresh = after.round === before.round ? after.taken.slice(before.taken.length) : []
  const reversed = missionOf(after)?.mission.kind === "reversed"
  for (const trick of fresh) expect(trick.indexOf(winnerOf(after, trick)), "the winner of a trick").toBe(modelWinner(namedTrick(after, trick), reversed))
  if (after.sheet.length > before.sheet.length) {
    expect(after.sheet.at(-1)!.pilis, "the Pilis of a round").toEqual(modelPilis(after, totalsOf(before)))
    seen.add(missionOf(after)?.mission.kind ?? "none")
  }
}

function playGame(n: number, seed: number, options: Record<string, unknown>, clocked: boolean, seen: Set<string>): State {
  const rng = createRng(seed)
  let s = deepFreeze(newState(n, seed, options))
  let clock = 0
  if (clocked) s = deepFreeze(GAME.begin!(s, clock))
  for (let moves = 0; !GAME.isOver(s); moves++) {
    if (moves > 5_000) throw new Error("the game does not end")
    expect(problems(s), `move ${moves}`).toEqual([])
    if (moves % 13 === 0) {
      for (const action of junk(s)) {
        const code = refusal(() => step(s, action as Action))
        expect(PILI_PILI_ERROR_CODES as readonly string[], JSON.stringify(action)).toContain(code)
      }
    }
    const due = deadlineOf(GAME, s)
    const waiting = waitingPlayers(GAME, s)
    let next: State
    if (due && (waiting.length === 0 || rng() < 0.3)) {
      clock = Math.max(clock, due.at)
      next = stepOf(GAME, s, { ...due.action, at: due.at }).state
    } else if (rng() < 0.15) {
      clock += 1000
      next = playFor(GAME, s, waiting[Math.floor(rng() * waiting.length)]!, clocked ? clock : undefined)
    } else {
      clock += 1000
      const action = randomAction(s, rng)
      next = step(s, (clocked ? { ...action, at: clock } : action) as Action).state
    }
    checkMove(s, next, seen)
    s = deepFreeze(next)
  }
  expect(problems(s)).toEqual([])
  return s
}

describe("whole games played at random", () => {
  const seen = new Set<string>()

  it.each([2, 3, 4, 5, 6, 7, 8])("keep the rules at %i players", (n) => {
    for (let i = 0; i < 6; i++) {
      for (const [options, clocked] of [
        [{ missions: "all" }, i % 2 === 0],
        [{ missions: "standard" }, i % 2 === 1],
        [{ missions: "none" }, false],
      ] as const) {
        const end = playGame(n, seedOf(i * 10 + n), options, clocked, seen)
        const view = GAME.view(end, null)
        expect(Math.max(...totalsOf(end))).toBeGreaterThanOrEqual(6)
        expect(view.results!.winners.length).toBeGreaterThan(0)
        expect(view.results!.players.map((p) => p.total)).toEqual([...view.results!.players.map((p) => p.total)].sort((a, b) => a - b))
        for (const player of view.results!.players) expect(player.detail[0]!.points + player.detail[1]!.points).toBe(player.total)
      }
    }
  })

  it("met every mission and the rounds with none", () => {
    expect([...seen].sort()).toEqual(
      [
        "pass",
        "pass-hand",
        "no-bet",
        "forehead",
        "one-more",
        "face-up",
        "bet-kept",
        "together",
        "reversed",
        "three-seconds",
        "first-last",
        "blind",
        "no-copy",
        "partner",
        "high-low",
        "hot",
        "swap",
        "none",
      ].sort(),
    )
  })

  it("seat the table's bounds", () => {
    expect([GAME.minPlayers, GAME.maxPlayers]).toEqual([MIN_PLAYERS, MAX_PLAYERS])
  })
})
