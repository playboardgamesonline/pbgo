import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { type AnyGameDefinition, createRng, deadlineOf, playStepFor, setupOf, stepOf, waitingPlayers } from "@pbgo/engine-kit"
import { describe, expect, it } from "vitest"
import { GAMES } from "./registry"

// A table that is being played when a new version goes online is played on by the new engine, from the state the former one wrote. Each file of `stored-states/` holds states of a live game as they were stored in the middle of a game, and is
// never written again: an engine that cannot play one to its end would break the tables in progress (`docs/engine/01-the-game/09-state.md`, "The tables in progress").
const FOLDER = fileURLToPath(new URL("stored-states/", import.meta.url))

type Stored = { options: Record<string, unknown>; players: string[]; states: unknown[] }

const live = GAMES.filter((game) => game.live).map((game) => game.slug)
const engineOf = async (slug: string) => ((await import(`../../../games/${slug}/packages/engine/src/index.ts`)) as { GAME: AnyGameDefinition }).GAME

/** More moves than any game takes */
const MOST_MOVES = 5000

/** Plays `state` with nobody at the keyboard, as the server plays for absent players, and gives the states it goes through, the one of the end last */
function* playOn(GAME: AnyGameDefinition, state: unknown): Generator<unknown> {
  const rng = createRng(11)
  let now = 1_000_000_000_000
  for (let moves = 0; moves < MOST_MOVES && !GAME.isOver(state); moves++) {
    const waiting = waitingPlayers(GAME, state)
    const due = deadlineOf(GAME, state)
    now = Math.max(now + 1000, due && waiting.length === 0 ? due.at : 0)
    if (waiting.length > 0) state = playStepFor(GAME, state, waiting[Math.floor(rng() * waiting.length)]!, now).state
    else if (due) state = stepOf(GAME, state, { ...due.action, at: now } as never).state
    else throw new Error("the game waits for nobody and has no clock")
    yield state
  }
}

/** The states of a new game to keep: near its start, in its middle and near its end, at a table of the usual size with every switch of the game off, then on */
function sample(GAME: AnyGameDefinition): Stored[] {
  const players = Array.from({ length: Math.min(GAME.maxPlayers, Math.max(GAME.minPlayers, 3)) }, (_, i) => `p${i}`)
  const switches = Object.fromEntries(Object.entries(GAME.options).filter(([, option]) => typeof (option as { default?: unknown }).default === "boolean").map(([key]) => [key, true]))
  return [{}, ...(Object.keys(switches).length > 0 ? [switches] : [])].map((options) => {
    const first = setupOf(GAME, { players: players.map((id) => ({ id, nickname: id })), options: options as never, seed: "5".repeat(64) }).state
    const states = [...playOn(GAME, GAME.begin ? GAME.begin(first, 1_000_000_000_000) : first)]
    return { options, players, states: [0.05, 0.5, 0.95].map((share) => states[Math.floor(states.length * share)]) }
  })
}

describe("the states stored by a former version", () => {
  it("are kept for every live game", async () => {
    // A game that goes live gets its file on the first run on a developer's machine; the file is committed with it
    if (!process.env.CI) for (const slug of live) if (!existsSync(`${FOLDER}${slug}.json`)) writeFileSync(`${FOLDER}${slug}.json`, `${JSON.stringify(sample(await engineOf(slug)))}\n`)
    expect(readdirSync(FOLDER).map((file) => file.replace(".json", ""))).toEqual(expect.arrayContaining(live))
  })

  it.each(live)("are played to their end by the engine of %s", async (slug) => {
    const GAME = await engineOf(slug)
    for (const { players, states } of JSON.parse(readFileSync(`${FOLDER}${slug}.json`, "utf8")) as Stored[]) {
      for (const state of states) {
        let last = state
        for (const viewer of [...players, null]) expect(() => GAME.view(state, viewer)).not.toThrow()
        for (const next of playOn(GAME, state)) last = next
        expect(GAME.isOver(last)).toBe(true)
      }
    }
  })
})
