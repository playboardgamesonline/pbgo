import type { Metadata } from "next"
import { GamesPage } from "@pbgo/core/pages/admin/platform-games"
import { periodOf } from "@pbgo/core/lib/gamemaster-stats"
import { GAMES } from "@pbgo/games/registry"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: "Games" }

/** `/gamemaster/games`: a card of figures for each game, over a rolling period (`?period=24h|7d|30d|all`, 30 days by default). A static segment, so it answers before `/gamemaster/[game]`. */
export default async function GamemasterGames({ searchParams }: PageProps<"/gamemaster/games">) {
  return <GamesPage games={GAMES} period={periodOf((await searchParams).period, "30d")} />
}
