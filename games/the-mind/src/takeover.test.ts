import { describe, expect, it } from "vitest"
import { GAME, waitingPlayers, type Action, type State } from "@the-mind/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"

/**
 * Acceptance test of the takeover of absent players (engine contract v2).
 *
 * Three players sit at a table. Two of them never come
 * back: the third one plays for them, level after level, and finishes the game alone.
 *
 * Nothing here needs Supabase. The engine and the voting rules of core are the real ones, and the table, the clock, `jsonb` and the glue of
 * `POST /api/<slug>/games/<code>/takeover` are the rig of core (`takeoverRig`). Adapt this file with the engine: `humanMove` is the only part that knows the game.
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
]

/** What a human does on this board when the game waits for them: lays their hand on the table, then plays their lowest card */
function humanMove(state: State, playerId: string): Action {
  const { phase, me } = GAME.view(state, playerId)
  return phase === "focus" ? { type: "ready", playerId } : { type: "play", playerId, card: me!.hand[0]! }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove })
const { act, takeover, wait, turnTimeout } = rig
const finishAlone = (table: ReturnType<typeof rig.open>) => rig.finishAlone(table, "charlie")
/** A table that has just started: Alice and Bob left two minutes ago, Charlie is here. */
const openTable = () => rig.open({ present: ["charlie"] })

describe("absent players", () => {
  it("lets the third player finish a game where the other two never came back", () => {
    const table = openTable()
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])
    const { table: end, takeovers } = finishAlone(table)
    expect(end.state.phase).toBe("over")
    expect(takeovers.alice).toBeGreaterThan(0)
    expect(takeovers.bob).toBeGreaterThan(0)
    expect(GAME.view(end.state, "charlie").results?.players).toHaveLength(3)
  })

  it("needs the vote of every present player other than the one played for", () => {
    // Charlie and Bob are ready: the game waits for Alice
    const start = act(act(openTable(), "charlie"), "bob")
    const seen = { ...start.seen, bob: iso(start.now), charlie: iso(start.now) }
    const quiet = wait({ ...start, seen }, turnTimeout * SECOND)
    expect(waitingPlayers(GAME, quiet.state)).toEqual(["alice"])

    const one = takeover(quiet, "charlie", ["alice"])
    expect(one.play).toEqual([])
    const two = takeover(one.table, "bob", ["alice"])
    expect(two.play).toEqual(["alice"])
  })
})
