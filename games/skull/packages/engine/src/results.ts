import { type Results, ranks } from "@pbgo/engine-kit"
import { DISCS_EACH, type State } from "./types"
import { discsOf } from "./machine"

/** The winner first, whether by two challenges or as the last one in the game; the others by the challenges they won, then the discs they have left */
export function results({ stage, players }: State): Results {
  const winner = stage.kind === "over" ? stage.winner : -1
  const worth = players.map((player, seat) => (seat === winner ? Infinity : player.wins * (DISCS_EACH + 1) + discsOf(player).length))
  const rank = ranks(worth, "high")
  return {
    players: players.map(({ id, wins }, seat) => ({ playerId: id, total: wins, rank: rank[seat]!, detail: [] })).sort((a, b) => a.rank - b.rank),
    winners: players.filter((_, seat) => seat === winner).map(({ id }) => id),
  }
}
