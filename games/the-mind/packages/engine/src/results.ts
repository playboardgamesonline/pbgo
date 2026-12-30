import type { Results } from "@pbgo/engine-kit"
import { clearedOf } from "./machine"
import type { State } from "./types"

/** The table wins or loses together: it wins with every level cleared, and its score is how many it cleared */
export function results(state: State): Results {
  const cleared = clearedOf(state)
  const won = state.lives > 0
  return {
    players: state.players.map(({ id }) => ({ playerId: id, total: cleared, rank: 1, detail: [{ key: "levels", points: cleared }] })),
    winners: won ? state.players.map(({ id }) => id) : [],
    coop: won ? "won" : "lost",
  }
}
