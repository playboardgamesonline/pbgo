import { describe, expect, it } from "vitest"
import { GAME, waitingPlayers, type Action, type LogEntry, type State, type TrioEvent } from "@trio/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2), on Trio.
 *
 * Three players sit at a table. Two of them never come back: the third one plays for them, vote after vote, and finishes the game alone.
 *
 * Nothing here needs Supabase. The engine and the voting rules of core are the real ones, and the table, the clock, `jsonb` and the glue of `POST /api/<slug>/games/<code>/takeover` are the rig of core (`takeoverRig`). Adapt this file with the engine: `humanMove` is the
 * only part that knows Trio. The table plays the Simple mode, the shorter of the two (any three trios win, where the Spicy mode wants two connected ones), and the game is played to its end at a few seeds: what is asserted holds for any of them, never a
 * count of moves.
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
]

/**
 * What a human does on this board when the game waits for them (one card at a time, one player at a time): reveals the lowest card of their own hand while it holds one, else the first face-down card of the middle, else the lowest card of the first other
 * hand that holds one. Every one of them is a card the board offers (`turn.ts`), and one of them is always there: a turn reveals three cards at the most, and the cards of the box are all in play.
 */
function humanMove(state: State, playerId: string): Action {
  const view = GAME.view(state, playerId)
  const mine = view.players.find((player) => player.id === playerId)
  if (mine && mine.cards > 0) return { type: "reveal", playerId, target: playerId, end: "lowest" }
  const place = view.middle.findIndex((slot) => slot !== null && slot.face === null)
  if (place >= 0) return { type: "reveal", playerId, place }
  const other = view.players.find((player) => player.id !== playerId && player.cards > 0)!
  return { type: "reveal", playerId, target: other.id, end: "lowest" }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove, maxSteps: 5000 })
const { takeover, wait, turnTimeout } = rig
const finishAlone = (table: ReturnType<typeof rig.open>) => rig.finishAlone(table, "charlie")
/** A table that has just started, in the Simple mode: Alice and Bob left two minutes ago, Charlie is here. */
const openTable = (seed = 11) => rig.open({ present: ["charlie"], options: { spicy: false }, seed })

/** The cards a player revealed, as the log tells them: from the middle or from the end of a hand */
const revealsOf = (log: LogEntry<TrioEvent>[], playerId: string) => log.filter(({ event }) => event.kind === "reveal" && event.by === playerId).length

describe("absent players", () => {
  it.each([11, 12, 13, 14])("lets the third player finish a game where the other two never came back (seed %i)", (seed) => {
    const table = openTable(seed)
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])
    // One player at a time: the vote of Charlie is for that one player
    expect(waitingPlayers(GAME, table.state)).toHaveLength(1)

    const { table: end, takeovers } = finishAlone(table)
    expect(GAME.isOver(end.state)).toBe(true)
    // Turn after turn, the absent players were played for: whole turns of cards revealed
    expect(takeovers.alice).toBeGreaterThan(0)
    expect(takeovers.bob).toBeGreaterThan(0)
    expect(revealsOf(end.log, "alice")).toBeGreaterThan(0)
    expect(revealsOf(end.log, "bob")).toBeGreaterThan(0)
    // ...to the end of the game: one winner, everybody has a result, and nobody is waited for
    const results = GAME.view(end.state, "charlie").results
    expect(results?.players).toHaveLength(3)
    expect(results?.winners).toHaveLength(1)
    expect(waitingPlayers(GAME, end.state)).toEqual([])
  })

  it("needs the vote of every present player other than the one played for", () => {
    // Everybody is here this time: the player the game waits for is played for once the two others have voted
    const start = openTable()
    const [target] = waitingPlayers(GAME, start.state)
    const [first, second] = PLAYERS.map((player) => player.id).filter((id) => id !== target)
    const seen = Object.fromEntries(PLAYERS.map((player) => [player.id, iso(start.now)]))
    const quiet = wait({ ...start, seen }, turnTimeout * SECOND)

    const one = takeover(quiet, first!)
    expect(one.play).toEqual([])
    expect(waitingPlayers(GAME, one.table.state)).toEqual([target])
    expect(one.table.votes).toHaveLength(1)

    const two = takeover(one.table, second!)
    expect(two.play).toEqual([target])
    expect(waitingPlayers(GAME, two.table.state)).not.toContain(target)
  })
})
