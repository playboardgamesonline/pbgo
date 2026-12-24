import type { Results } from "@pbgo/engine-kit"
import type { State } from "./types"

/** The ranking of a finished game: the most points win, and equal totals share a place. */
export function results(state: State): Results {
  const totals = state.players.map((j) => ({ playerId: j.id, total: j.pointsPerRound.reduce((a, b) => a + b, 0), j }))
  const best = Math.max(...totals.map((t) => t.total))
  return {
    players: totals
      .map((t) => ({
        playerId: t.playerId,
        total: t.total,
        rank: 1 + totals.filter((o) => o.total > t.total).length,
        // One line per round: its words (`score.round`, "Round {n}") are written in the game's Sanity, the engine gives the key and the number
        detail: t.j.pointsPerRound.map((points, m) => ({ key: "round", values: { n: m + 1 }, points })),
      }))
      .sort((a, b) => a.rank - b.rank),
    winners: totals.filter((t) => t.total === best).map((t) => t.playerId),
  }
}
