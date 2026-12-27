import { ranks, type Results } from "@pbgo/engine-kit"
import { teamOf, totalsOf } from "./machine"
import type { State } from "./types"

/** The ranking of a finished game: the team with the higher total wins, both its players first */
export function results(state: State): Results {
  const totals = totalsOf(state)
  // the competition ranking over the four players: both partners of the winning team first, the other two third
  const places = ranks(state.players.map((_, seat) => totals[teamOf(seat)]), "high")
  return {
    players: state.players
      .map((player, seat) => {
        const team = teamOf(seat)
        return {
          playerId: player.id,
          total: totals[team],
          rank: places[seat]!,
          detail: state.teams[team].pointsPerRound.map((points, m) => ({ key: "round", values: { n: m + 1 }, points })),
        }
      })
      .sort((a, b) => a.rank - b.rank),
    winners: state.players.filter((_, seat) => places[seat] === 1).map((player) => player.id),
  }
}
