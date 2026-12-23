import type { Metadata } from "next"
import { CreateSheet } from "@/components/create-sheet"
import { CreateTableView } from "@/components/create-table-view"
import { GamePageView } from "@/components/game-page-view"
import { getGamePage } from "@/lib/game-page"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"
import { localeOfParams } from "@/lib/i18n/params"

// The sheet that opens a table of a game in another language, `/fr/game/<slug>/new`: the one of `/game/<slug>/new` with every word in it, never indexed either.

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/game/[slug]/new">): Promise<Metadata> {
  const locale = await localeOfParams(params)
  const game = await getGamePage((await params).slug, locale)
  return game ? { title: `${game.name} · ${GAME_PAGE_TEXTS[locale].createTitle}`, robots: { index: false, follow: false } } : {}
}

export default async function TranslatedNewTablePage({ params }: PageProps<"/intl/[lang]/game/[slug]/new">) {
  const locale = await localeOfParams(params)
  const { slug } = await params
  return (
    <>
      <GamePageView slug={slug} locale={locale} />
      <CreateSheet over={false}>
        <CreateTableView slug={slug} locale={locale} />
      </CreateSheet>
    </>
  )
}
