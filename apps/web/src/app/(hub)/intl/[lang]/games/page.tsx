import type { Metadata } from "next"
import { GamesView } from "@/components/games-view"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import { localizedMetadata } from "@/lib/i18n/metadata"
import { localeOfParams } from "@/lib/i18n/params"

// Every game of the catalog in another language (`/fr/games`…): the same page as `/games` (`GamesView`).

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/games">): Promise<Metadata> {
  const locale = await localeOfParams(params)
  return localizedMetadata("/games", locale, { title: HUB_TEXTS[locale].games.metaTitle, description: HUB_TEXTS[locale].games.metaDescription })
}

export default async function LocalizedGamesPage({ params }: PageProps<"/intl/[lang]/games">) {
  return <GamesView locale={await localeOfParams(params)} />
}
