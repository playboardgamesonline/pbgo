import type { Metadata } from "next"
import { PlayersPage } from "@pbgo/core/pages/admin/platform"
import { GAMES } from "@pbgo/games/registry"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: "Players" }

/**
 * `/gamemaster/players`: the members, who plays and who comes back, and every player since the analytics began, with a search, filters
 * and pages in the address (`?q=&kind=&game=&country=&sort=&page=`). A static segment, so it answers before `/gamemaster/[game]`.
 */
export default async function GamemasterPlayers({ searchParams }: PageProps<"/gamemaster/players">) {
  return <PlayersPage games={GAMES} searchParams={await searchParams} />
}
