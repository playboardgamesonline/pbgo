import type { Metadata } from "next"
import { PlayersPage } from "@pbgo/core/pages/admin/platform"
import { GAMES } from "@pbgo/games/registry"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: "Players" }

/** `/gamemaster/players`: the members, who plays and who comes back. A static segment, so it answers before `/gamemaster/[game]`. */
export default function GamemasterPlayers() {
  return <PlayersPage games={GAMES} />
}
