import { describe, expect, it } from "vitest"
import { GAME, waitingPlayers, type Action, type LogEntry, type State, type TimeBombEvent } from "@time-bomb/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2), on TimeBomb.
 *
 * Four players sit at a table, the fewest the game takes. Three of them never come back: the fourth plays for them, vote after vote, and finishes the game alone.
 *
 * Nothing here needs Supabase. The engine and the voting rules of core are the real ones, and the table, the clock, `jsonb` and the glue of `POST /api/<slug>/games/<code>/takeover` are the rig of core (`takeoverRig`). `humanMove` is the only part
 * that knows TimeBomb. The game has no option that makes it shorter (it lasts four rounds at the most, one cut per player in each), so it is played to its end at a few seeds: what is asserted holds for any of them, never a count of moves, since
 * the bomb may end a game at its first cut.
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
  { id: "dana", nickname: "Dana" },
]

/**
 * What a human does on this board when the game waits for them: they hold the wire cutters, so they press a face-down wire of another player. The last player the view offers and the last place of their row that still holds a wire: not the
 * absent players' own choice (the first after them clockwise, their first place), so that both kinds of move are played.
 */
function humanMove(state: State, playerId: string): Action {
  const view = GAME.view(state, playerId)
  if (view.phase.kind !== "cut") throw new Error("the game is over: nobody is waited for")
  const target = view.phase.targets.at(-1)!
  const row = view.players.find((player) => player.id === target)!.wires
  const position = row.findLastIndex((place) => !place.cut)
  return { type: "cut", playerId, target, position }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove })
const { takeover, wait, turnTimeout } = rig
const finishAlone = (table: ReturnType<typeof rig.open>) => rig.finishAlone(table, "dana")
/** A table that has just started: Alice, Bob and Charlie left two minutes ago, Dana is here. */
const openTable = (seed = 11) => rig.open({ present: ["dana"], seed })

/** The cuts made by `playerId`, as the log of the table tells them. */
const cutsBy = (log: LogEntry<TimeBombEvent>[], playerId: string) => log.filter(({ event }) => event.kind === "cut" && event.by === playerId).length

describe("absent players", () => {
  it.each([11, 12, 13, 14, 15, 16])("lets the fourth player finish a game where the other three never came back (seed %i)", (seed) => {
    const table = openTable(seed)
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["dana"])
    // One player at a time: the holder of the wire cutters, whoever they are
    expect(waitingPlayers(GAME, table.state)).toHaveLength(1)

    const { table: end, takeovers } = finishAlone(table)
    expect(GAME.isOver(end.state)).toBe(true)
    // Every cut an absent player made was a takeover, one cut each: the wire cutters reached them and the table played for them, as often as they held them
    for (const absent of ["alice", "bob", "charlie"]) expect(cutsBy(end.log, absent), absent).toBe(takeovers[absent] ?? 0)
    // ...to the end of the game: everybody has a result, a team won (each of its members), and nobody is waited for
    const results = GAME.view(end.state, "dana").results
    expect(results?.players).toHaveLength(4)
    expect(results?.winners.length).toBeGreaterThan(0)
    expect(new Set(results?.players.filter((player) => results.winners.includes(player.playerId)).map((player) => player.team)).size).toBe(1)
    expect(waitingPlayers(GAME, end.state)).toEqual([])
  })

  it("plays for the absent players over a whole game at some seed, round after round", () => {
    // At some seed the wire cutters go round the table more than once: the takeover is what moves it on for the three who left
    const played = [11, 12, 13, 14, 15, 16].map((seed) => finishAlone(openTable(seed)).takeovers)
    expect(played.some((takeovers) => ["alice", "bob", "charlie"].every((absent) => (takeovers[absent] ?? 0) > 0))).toBe(true)
  })

  it("needs the vote of every present player other than the one played for", () => {
    // Everybody is here this time: the player the game waits for is played for once the three others have voted
    const start = openTable()
    const [target] = waitingPlayers(GAME, start.state)
    const voters = PLAYERS.map((player) => player.id).filter((id) => id !== target)
    const seen = Object.fromEntries(PLAYERS.map((player) => [player.id, iso(start.now)]))
    const quiet = wait({ ...start, seen }, turnTimeout * SECOND)

    const one = takeover(quiet, voters[0]!)
    expect(one.play).toEqual([])
    expect(waitingPlayers(GAME, one.table.state)).toEqual([target])
    expect(one.table.votes).toHaveLength(1)

    const two = takeover(one.table, voters[1]!)
    expect(two.play).toEqual([])
    expect(two.table.votes).toHaveLength(2)

    const three = takeover(two.table, voters[2]!)
    expect(three.play).toEqual([target])
    expect(waitingPlayers(GAME, three.table.state)).not.toContain(target)
  })
})
