import { ranks, type Results } from "@pbgo/engine-kit"
import { totalsOf } from "./machine"
import type { State } from "./types"

/** The ranking of a finished game: the fewest points win, and equal totals share a place */
export function results(state: State): Results {
  const totals = totalsOf(state)
  const places = ranks(totals, "low")
  return {
    players: state.players
      .map((player, seat) => ({
        playerId: player.id,
        total: totals[seat]!,
        rank: places[seat]!,
        detail: player.pointsPerRound.map((points, m) => ({ key: "round", values: { n: m + 1 }, points })),
      }))
      .sort((a, b) => a.rank - b.rank),
    winners: state.players.filter((_, seat) => places[seat] === 1).map((player) => player.id),
  }
}
