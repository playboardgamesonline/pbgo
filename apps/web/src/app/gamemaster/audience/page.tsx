import type { Metadata } from "next"
import { AudiencePage } from "@pbgo/core/pages/admin/platform-audience"
import { periodOf } from "@pbgo/core/lib/gamemaster-stats"
import { GAMES } from "@pbgo/games/registry"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: "Audience" }

/** `/gamemaster/audience`: who the players are as a whole, then the visitors of a rolling period (`?period=24h|7d|30d|all`, 30 days by default). A static segment, so it answers before `/gamemaster/[game]`. */
export default async function GamemasterAudience({ searchParams }: PageProps<"/gamemaster/audience">) {
  return <AudiencePage games={GAMES} period={periodOf((await searchParams).period, "30d")} />
}
