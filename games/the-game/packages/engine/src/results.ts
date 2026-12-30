import type { Results } from "@pbgo/engine-kit"
import { placedOf } from "./machine"
import { type State, TOTAL } from "./types"

/** The table wins or loses together: it wins with the 98 cards laid, and its score is how many it laid */
export function results(state: State): Results {
  const placed = placedOf(state)
  const won = placed === TOTAL
  return {
    players: state.players.map(({ id }) => ({ playerId: id, total: placed, rank: 1, detail: [{ key: "placed", points: placed }] })),
    winners: won ? state.players.map(({ id }) => id) : [],
    coop: won ? "won" : "lost",
  }
}
