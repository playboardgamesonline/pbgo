import type { Metadata } from "next"
import { SearchesPage } from "@pbgo/core/pages/admin/searches"
import { periodOf } from "@pbgo/core/lib/gamemaster-stats"
import { GAMES } from "@pbgo/games/registry"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: "Searches" }

/** `/gamemaster/searches`: what people look for, over a rolling period (`?period=24h|7d|30d|all`, 30 days by default). A static segment, so it answers before `/gamemaster/[game]`. */
export default async function GamemasterSearches({ searchParams }: PageProps<"/gamemaster/searches">) {
  return <SearchesPage games={GAMES} period={periodOf((await searchParams).period, "30d")} />
}
