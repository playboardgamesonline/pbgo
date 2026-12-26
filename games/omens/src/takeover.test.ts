import { describe, expect, it } from "vitest"
import { autoPlayFor, GAME, moveFor, type State, waitingPlayers } from "@omens/engine"
import { presentPlayers } from "@pbgo/core/server/takeover"
import { takeoverRig } from "@pbgo/core/server/takeover-rig"

/** Acceptance test of the takeover of absent players: three of the four players never come back, and the fourth plays for them, vote after vote, and finishes the game alone. The rig is core's (`takeoverRig`) */

// Ids of different lengths on purpose: the seat order is not the order `jsonb` gives the keys back in
const PLAYERS = [
  { id: "alice", nickname: "Alice" },
  { id: "bob", nickname: "Bob" },
  { id: "charlie", nickname: "Charlie" },
  { id: "dominique", nickname: "Dominique" },
]

const rig = takeoverRig({ game: GAME, players: PLAYERS, humanMove: (state: State, playerId: string) => moveFor(state, state.seats.indexOf(playerId)) })

describe("absent players", () => {
  it("lets the last player finish a game where the others never came back", () => {
    const table = rig.open({ present: ["charlie"] })
    expect(presentPlayers(PLAYERS, table.seen, table.now)).toEqual(["charlie"])
    const { table: end, takeovers } = rig.finishAlone(table, "charlie")
    expect(GAME.view(end.state, "charlie").phase.kind).toBe("over")
    expect(takeovers.alice).toBeGreaterThan(0)
    expect(GAME.view(end.state, "charlie").results?.players).toHaveLength(4)
  })

  it("plays a move that the rules allow for whoever the game waits for", () => {
    const { state } = rig.open({ present: ["charlie"] })
    const [first] = waitingPlayers(GAME, state)
    expect(autoPlayFor(state, first!)).not.toEqual(state)
  })
})
