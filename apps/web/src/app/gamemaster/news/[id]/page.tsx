import type { Metadata } from "next"
import { NewsEditPage } from "@pbgo/core/pages/admin/news"
import { GAMES } from "@pbgo/games/registry"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: "News" }

/** `/gamemaster/news/<id>`: the editor of an article (`new` for a new one). */
export default async function GamemasterNewsArticle({ params }: { params: Promise<{ id: string }> }) {
  return <NewsEditPage games={GAMES} id={(await params).id} />
}
