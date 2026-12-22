import type { Metadata } from "next"
import { CreateTableView } from "@/components/create-table-view"
import { getGamePage } from "@/lib/game-page"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"

// The page that opens a table of a game, on a phone (`CreateTableView`). A tool of the game's page, not a page to find: never indexed, and robots.txt keeps crawlers out of it (`/game/*/`).

export async function generateMetadata({ params }: PageProps<"/game/[slug]/new">): Promise<Metadata> {
  const game = await getGamePage((await params).slug)
  return game ? { title: `${game.name} · ${GAME_PAGE_TEXTS.en.createTitle}`, robots: { index: false, follow: false } } : {}
}

export default async function NewTablePage({ params }: PageProps<"/game/[slug]/new">) {
  return <CreateTableView slug={(await params).slug} />
}
