import { type Rng, createRng, isEngineError, keyOfId, playStepFor, stepOf } from "@pbgo/engine-kit"
import { reorderKeys } from "@pbgo/engine-kit/testing"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CATALOGUE, COLORS, TOP_SCORE, partsOf, ratingOf } from "./catalogue"
import { GAME } from "./game"
import { results } from "./results"
import type { Action, HanabiEvent, State } from "./types"
import { HANABI_ERROR_CODES } from "./types"
import { knowingAction, problems, randomAction, seedOf, waiting } from "./test-utils"

afterEach(() => vi.restoreAllMocks())

/** The score written again from the names of the faces on the fireworks (2019 rulebook, p. 6): the highest value of each, 0 for a colour with none. */
function scoreFromFaces(s: State): number {
  return COLORS.reduce((sum, _, i) => sum + Math.max(0, ...s.fireworks[i]!.map((id) => partsOf(keyOfId(s.ids, CATALOGUE, id)).value)), 0)
}

/** Actions a client could send that are no move of the game, in the fields the actions of the game have. */
function junkFor(s: State, rng: Rng): Record<string, unknown>[] {
  const someone = s.seats[Math.floor(rng() * s.seats.length)]!
  const mover = s.seats[s.turn]!
  const other = s.seats[(s.turn + 1) % s.seats.length]!
  return [
    { type: "play", playerId: someone, card: "1" },
    { type: "discard", playerId: someone, card: -1 },
    { type: "play", playerId: "stranger", card: s.hands[0]![0]!.id },
    { type: "pass", playerId: someone },
    { type: "discard", playerId: someone, card: s.deck[0] ?? 0 },
    { type: "clue", playerId: mover, target: mover, color: "red" },
    { type: "clue", playerId: mover, target: "stranger", value: 1 },
    { type: "clue", playerId: mover, target: other, color: "multi" },
    { type: "clue", playerId: mover, target: other, value: "3" },
    { type: "clue", playerId: mover, target: other, color: "red", value: 3 },
    { type: "clue", playerId: mover, target: other },
    { type: "clue", playerId: mover, target: null, color: "red" },
  ]
}

type Seen = { endings: Set<string>; lastRounds: number; mistakesLost: number }

/**
 * Plays one whole game: at each move, the player of the turn plays a random legal action of a turn, or is played for when the seat is away. After every move
 * the state is sound, a stored copy of it plays the same, and the end is the booklet's.
 */
function playGame(n: number, game: number, seen: Seen): void {
  const rng = createRng(seedOf(game) + n)
  const away = new Set(Array.from({ length: n }, (_, seat) => seat).filter((seat) => seat % 2 === 1 && game % 2 === 1))
  let s: State = GAME.setup({ players: Array.from({ length: n }, (_, i) => ({ id: `seat-${i}-${"x".repeat(i)}`, nickname: `Player ${i}` })), options: {}, seed: seedOf(game + 100) })
  let lastRoundTurns: number | null = null
  for (let move = 0; ; move++) {
    expect(move, "a game ends within 200 moves").toBeLessThan(200)
    expect(problems(s), `move ${move}`).toEqual([])
    if (GAME.isOver(s)) break
    for (const junk of junkFor(s, rng)) {
      try {
        GAME.apply(s, junk as Action)
        throw new Error(`accepted ${JSON.stringify(junk)}`)
      } catch (error) {
        expect(isEngineError(error), String(error)).toBe(true)
        expect(HANABI_ERROR_CODES as readonly string[]).toContain((error as { code: string }).code)
      }
    }
    const [mover] = waiting(s)
    const seat = s.seats.indexOf(mover!)
    const choose = game % 3 === 0 ? randomAction : knowingAction
    const played = away.has(seat) && rng() < 0.34 ? playStepFor(GAME, s, mover!) : stepOf(GAME, s, choose(s, rng))
    // the same move on the state as jsonb gives it back
    if (!away.has(seat)) {
      const stored = reorderKeys(s)
      expect(GAME.isOver(stored)).toBe(GAME.isOver(s))
      expect(waiting(stored)).toEqual(waiting(s))
    }
    const kinds = played.events.map(({ event }) => event.kind)
    if (lastRoundTurns !== null) lastRoundTurns += 1
    if (kinds.includes("lastRound")) {
      expect(lastRoundTurns, "the last card is drawn once").toBeNull()
      expect(played.state.deck).toEqual([])
      lastRoundTurns = 0
      seen.lastRounds += 1
    }
    s = played.state
    const end = played.events.find(({ event }) => event.kind === "end")?.event as Extract<HanabiEvent, { kind: "end" }> | undefined
    expect(end !== undefined, "an end is said when, and only when, the game ends").toBe(GAME.isOver(s))
  }

  // the end the booklet says (p. 6): the third red token, the five fireworks, or the last round played by every player once, the drawer last
  const ended = results(s)!
  seen.endings.add(ended.ending)
  const fireworks = scoreFromFaces(s)
  if (s.mistakes === 3) {
    seen.mistakesLost += 1
    expect(ended).toMatchObject({ ending: "mistakes", coop: "lost", score: 0, rating: null, winners: [] })
  } else if (fireworks === TOP_SCORE) {
    expect(ended).toMatchObject({ ending: "fireworks", coop: "won", score: 25, rating: "legendary" })
  } else {
    expect(ended.ending).toBe("lastRound")
    expect(lastRoundTurns, "every player plays once in the last round").toBe(n)
    expect(ended).toMatchObject({ coop: "won", score: fireworks, rating: ratingOf(fireworks), winners: s.seats })
  }
  for (const row of ended.players) expect([row.rank, row.total]).toEqual([1, ended.score])
}

describe("whole games (2019 rulebook, pp. 2–6)", () => {
  it("play to their end at every table size, with random moves and players away, and end as the booklet says", () => {
    const random = vi.spyOn(Math, "random")
    const seen: Seen = { endings: new Set(), lastRounds: 0, mistakesLost: 0 }
    for (let n = 2; n <= 5; n++) for (let game = 0; game < 12; game++) playGame(n, game, seen)
    expect(random).not.toHaveBeenCalled()
    // the random players lose to their mistakes, the players who see their cards reach the last round, and some of them complete the five fireworks
    expect([...seen.endings].sort()).toEqual(["fireworks", "lastRound", "mistakes"])
    expect(seen.mistakesLost).toBeGreaterThan(0)
    expect(seen.lastRounds).toBeGreaterThan(0)
  }, 120_000)
})
