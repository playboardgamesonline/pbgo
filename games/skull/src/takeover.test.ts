import { presentPlayers } from "@pbgo/core/server/takeover"
import { iso, SECOND, takeoverRig } from "@pbgo/core/server/takeover-rig"
import { type Action, GAME, type State, waitingPlayers } from "@skull/engine"
import { describe, expect, it } from "vitest"

/**
 * Acceptance test of the takeover of absent players: three players sit at a table, two of them never come back, and the third one plays for them, vote after vote, and finishes the game alone. The engine and the voting rules of core are the real ones, the
 * table, the clock and `jsonb` are the rig of core (`takeoverRig`).
 */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
]

/** What a human does on this board when the game waits for them: lays one disc, then bids as low as they can or passes */
function humanMove(state: State, playerId: string): Action {
  const view = GAME.view(state, playerId)
  const moves = view.moves!
  if (moves.pass) return { type: "pass", playerId }
  if (moves.bid) return { type: "bid", playerId, amount: moves.bid.min }
  if (moves.place) return { type: "place", playerId, disc: view.me!.hand[0]!.id }
  if (moves.flip.length > 0) return { type: "flip", playerId, owner: moves.flip[0]! }
  if (moves.discard) return { type: "discard", playerId, disc: [...view.me!.hand, ...view.me!.stack][0]!.id }
  return { type: "starter", playerId, starter: moves.starter[0]! }
}

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove })
const { act, takeover, wait, turnTimeout } = rig
/** A table that has just started: Alice and Bob left two minutes ago, Charlie is here. */
const openTable = () => rig.open({ present: ["charlie"] })

describe("absent players", () => {
  it("lets the third player finish a game where the other two never came back", () => {
    const table = openTable()
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])
    const { table: end, takeovers } = rig.finishAlone(table, "charlie")
    expect(end.state.stage.kind).toBe("over")
    expect(takeovers.alice).toBeGreaterThan(0)
    expect(takeovers.bob).toBeGreaterThan(0)
    expect(GAME.view(end.state, "charlie").results?.players).toHaveLength(3)
  })

  it("needs the vote of every present player other than the one played for", () => {
    // Charlie has laid a disc: the game waits for Alice and Bob, and Bob is here with Charlie
    const start = act(openTable(), "charlie")
    const seen = { ...start.seen, bob: iso(start.now), charlie: iso(start.now) }
    const quiet = wait({ ...start, seen }, turnTimeout * SECOND)
    expect(waitingPlayers(GAME, quiet.state)).toEqual(["alice", "bob"])

    const one = takeover(quiet, "charlie", ["alice"])
    expect(one.play).toEqual([])
    const two = takeover(one.table, "bob", ["alice"])
    expect(two.play).toEqual(["alice"])
    expect(waitingPlayers(GAME, two.table.state)).not.toContain("alice")
  })
})
