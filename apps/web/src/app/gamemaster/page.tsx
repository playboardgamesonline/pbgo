import { DashboardPage } from "@pbgo/core/pages/admin/platform-dashboard"
import { periodOf } from "@pbgo/core/lib/gamemaster-stats"
import { GAMES } from "@pbgo/games/registry"

export const dynamic = "force-dynamic"

/** `/gamemaster`: the dashboard of the whole platform, every game together, over a rolling period (`?period=24h|7d|30d|all`, 24 h by default). */
export default async function Gamemaster({ searchParams }: PageProps<"/gamemaster">) {
  return <DashboardPage games={GAMES} period={periodOf((await searchParams).period)} />
}
