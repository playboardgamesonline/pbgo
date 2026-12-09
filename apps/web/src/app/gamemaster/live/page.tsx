import type { Metadata } from "next"
import { LivePage } from "@pbgo/core/pages/admin/live"
import { GAMES } from "@pbgo/games/registry"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: "Live" }

/** `/gamemaster/live`: players online and the tables of every game, drawn again every 10 seconds. A static segment, so it answers before `/gamemaster/[game]`. */
export default function GamemasterLive() {
  return <LivePage games={GAMES} />
}
