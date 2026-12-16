import type { Metadata } from "next"
import { gameMetadata } from "@pbgo/catalog/seo"
import { GamePageView } from "@/components/game-page-view"
import { getGamePage } from "@/lib/game-page"
import { localeOfParams } from "@/lib/i18n/params"
import { SHARE_IMAGE } from "@/lib/share-image"
import { SITE_NAME, SITE_URL } from "@/site"

// The page of a game in another language, `/fr/game/<slug>`, `/ja/game/<slug>` (served from here by the rewrite of the languages, `next.config.ts`): the page of `/game/<slug>` for the searches made in that language ("jouer à Skyjo en ligne"), with
// every word of the hub in it (`GAME_PAGE_TEXTS`, the components' `UI_WORDS_BY_LOCALE`). The game's description is its own in that language where the Studio has one (it writes four: French, Spanish, German and English), else the English one. It is indexed
// when the game has a description in that language, with the other pages of the game as `hreflang` alternates; without one the page is there all the same, `noindex` and canonical to the English one (`@pbgo/catalog/seo`, docs/catalog.md).

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/game/[slug]">): Promise<Metadata> {
  const locale = await localeOfParams(params)
  const game = await getGamePage((await params).slug, locale)
  if (!game) return {}
  return gameMetadata(game.seo, { url: SITE_URL, name: SITE_NAME, image: SHARE_IMAGE })
}

export default async function TranslatedGamePage({ params }: PageProps<"/intl/[lang]/game/[slug]">) {
  const locale = await localeOfParams(params)
  return <GamePageView slug={(await params).slug} locale={locale} />
}
