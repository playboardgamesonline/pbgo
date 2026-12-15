import type { Metadata } from "next"
import { NewsListPage } from "@pbgo/core/pages/admin/news"
import { GAMES } from "@pbgo/games/registry"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: "News" }

/** `/gamemaster/news`: the articles of the hub, written and published here. A static segment, so it answers before `/gamemaster/[game]`. */
export default function GamemasterNews() {
  return <NewsListPage games={GAMES} />
}
