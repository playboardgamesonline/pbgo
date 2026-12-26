import { ranks, type Results } from "@pbgo/engine-kit"
import { totalOf } from "./machine"
import type { State } from "./types"

/** The ranking of a finished game: the highest total first (the totals of a table always add up to 0) */
export function results(state: State): Results {
  const totals = state.players.map((player) => totalOf(player.scores))
  const places = ranks(totals, "high")
  return {
    players: state.players
      .map((player, seat) => ({
        playerId: player.id,
        total: totals[seat]!,
        rank: places[seat]!,
        detail: player.scores.map((points, m) => ({ key: "round", values: { n: m + 1 }, points })),
      }))
      .sort((a, b) => a.rank - b.rank),
    winners: state.players.filter((_, seat) => places[seat] === 1).map((player) => player.id),
  }
}
