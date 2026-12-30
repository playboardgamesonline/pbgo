import { type AnyGameDefinition, createRng, deadlineOf, playStepFor, setupOf, stepOf, waitingPlayers, type GameLength } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAMES } from "./registry"

// How long each game is at each speed of a table (`GAME.goalFor`): a fast table has a short game, one of the usual speed the platform's usual length, and a slow one or one with no timer the whole game of the rulebook.
const LENGTHS: GameLength[] = ["short", "usual", "full"]

/** What ends each game, short / usual / full, by number of players */
const GOALS: Record<string, Record<number, [number, number, number]>> = {
  "flip-7": { 3: [100, 150, 200], 8: [100, 150, 200] },
  "flip-7-vengeance": { 3: [100, 150, 200] },
  skyjo: { 2: [50, 75, 100], 8: [50, 75, 100] },
  "skull-king": { 2: [5, 7, 10], 6: [5, 7, 10] },
  odin: { 2: [5, 10, 15], 3: [5, 10, 15], 4: [5, 15, 15], 6: [5, 15, 15] },
  "love-letter": { 2: [3, 6, 6], 3: [3, 5, 5], 4: [2, 4, 4], 6: [2, 3, 3] },
  dnup: { 2: [1, 2, 2], 3: [3, 4, 4], 5: [3, 4, 4] },
  "pili-pili": { 2: [4, 6, 6], 8: [4, 6, 6] },
  omens: { 4: [1, 2, 2], 6: [1, 2, 2] },
  skull: { 3: [1, 2, 2], 6: [1, 2, 2] },
  "the-mind": { 2: [6, 12, 12], 3: [5, 10, 10], 4: [4, 8, 8] },
  schadenfreude: { 3: [20, 30, 40], 5: [20, 30, 40] },
}

/** The live games that end by themselves (a pack, a tower of cards) and have one length */
const ONE_LENGTH = ["courtisans", "hanabi", "trio", "the-game"]

const engineOf = async (slug: string) => ((await import(`../../../games/${slug}/packages/engine/src/index.ts`)) as { GAME: AnyGameDefinition }).GAME

/** How many moves a game takes with nobody at the keyboard, played to its end */
function movesOf(GAME: AnyGameDefinition, players: number, goal: number | undefined, seed: string): number {
  const rng = createRng(11)
  let now = 1_000_000_000_000
  let { state } = setupOf(GAME, { players: Array.from({ length: players }, (_, i) => ({ id: `p${i}`, nickname: `p${i}` })), options: {}, seed, ...(goal === undefined ? {} : { goal }) } as never)
  if (GAME.begin) state = GAME.begin(state, now)
  for (let moves = 0; moves < 5000; moves++) {
    if (GAME.isOver(state)) return moves
    const waiting = waitingPlayers(GAME, state)
    const due = deadlineOf(GAME, state)
    now = Math.max(now + 1000, due && waiting.length === 0 ? due.at : 0)
    if (waiting.length > 0) state = playStepFor(GAME, state, waiting[Math.floor(rng() * waiting.length)]!, now).state
    else if (due) state = stepOf(GAME, state, { ...due.action, at: now } as never).state
    else throw new Error("the game waits for nobody and has no clock")
  }
  throw new Error("the game does not end")
}

describe("the length of a game", () => {
  it("is known for every live game", () => {
    const live = GAMES.filter((game) => game.live).map((game) => game.slug)
    expect([...Object.keys(GOALS), ...ONE_LENGTH]).toEqual(expect.arrayContaining(live))
  })

  it.each(ONE_LENGTH)("%s has one length", async (slug) => {
    expect((await engineOf(slug)).goalFor).toBeUndefined()
  })

  it.each(Object.entries(GOALS))("%s ends at the goal of the table's speed", async (slug, byPlayers) => {
    const GAME = await engineOf(slug)
    for (const [count, goals] of Object.entries(byPlayers)) {
      const players = Math.max(Number(count), GAME.minPlayers)
      expect(LENGTHS.map((length) => GAME.goalFor!(length, players))).toEqual(goals)
    }
  })

  it.each(Object.entries(GOALS))("%s is shorter at a fast table, and the rulebook's with no goal", async (slug, byPlayers) => {
    const GAME = await engineOf(slug)
    const players = Math.max(Number(Object.keys(byPlayers)[0]), GAME.minPlayers)
    const total = (goal: number | undefined) => ["1", "2", "3", "4", "5"].reduce((sum, digit) => sum + movesOf(GAME, players, goal, digit.repeat(64)), 0)
    const full = total(GAME.goalFor!("full", players))
    expect(total(GAME.goalFor!("short", players))).toBeLessThan(full)
    expect(total(undefined)).toBe(full)
  })

  it.each(Object.keys(GOALS))("%s refuses a goal that is not a whole number of one or more", async (slug) => {
    const GAME = await engineOf(slug)
    const players = Array.from({ length: Math.max(3, GAME.minPlayers) }, (_, i) => ({ id: `p${i}`, nickname: `p${i}` }))
    for (const goal of [0, 2.5, Number.NaN]) expect(() => setupOf(GAME, { players, options: {}, seed: "1".repeat(64), goal } as never)).toThrow(RangeError)
  })
})
