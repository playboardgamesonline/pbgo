import type { Metadata } from "next"
import { GamesView } from "@/components/games-view"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import { localizedMetadata } from "@/lib/i18n/metadata"

// Every game of the catalog in English: the page itself is `GamesView`, written once for every language (`/fr/games`…: `app/(hub)/intl/[lang]/games/page.tsx`).
export const metadata: Metadata = localizedMetadata("/games", "en", { title: HUB_TEXTS.en.games.metaTitle, description: HUB_TEXTS.en.games.metaDescription })

export default function GamesPage() {
  return <GamesView locale="en" />
}
