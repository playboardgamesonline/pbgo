import type { Metadata } from "next"
import { CreateSheet } from "@/components/create-sheet"
import { CreateTableView } from "@/components/create-table-view"
import { GamePageView } from "@/components/game-page-view"
import { getGamePage } from "@/lib/game-page"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"

// The address of the sheet that opens a table of a game, on a phone (`CreateTableView`), typed or reloaded: the game's page with the sheet over it. A link of the site opens the same sheet over the page the visitor is on (`@modal/(.)game/[slug]/new`). A tool of the game's page, not a page to find: never indexed, and robots.txt keeps crawlers out of it (`/game/*/`).

export async function generateMetadata({ params }: PageProps<"/game/[slug]/new">): Promise<Metadata> {
  const game = await getGamePage((await params).slug)
  return game ? { title: `${game.name} · ${GAME_PAGE_TEXTS.en.createTitle}`, robots: { index: false, follow: false } } : {}
}

export default async function NewTablePage({ params }: PageProps<"/game/[slug]/new">) {
  const { slug } = await params
  return (
    <>
      <GamePageView slug={slug} />
      <CreateSheet over={false}>
        <CreateTableView slug={slug} />
      </CreateSheet>
    </>
  )
}
